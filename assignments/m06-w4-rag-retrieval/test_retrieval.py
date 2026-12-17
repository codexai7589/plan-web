import math
import random

import numpy as np
import pytest

import retrieval as R


# ------------------------------------------------------------------ chunking
def test_chunk_fixed_example_and_tail():
    assert R.chunk_fixed(range(10), 4, 1) == [[0, 1, 2, 3], [3, 4, 5, 6], [6, 7, 8, 9]]
    assert R.chunk_fixed(range(11), 4, 1) == [[0, 1, 2, 3], [3, 4, 5, 6], [6, 7, 8, 9], [9, 10]]  # the tail is kept
    assert R.chunk_fixed(range(6), 3, 0) == [[0, 1, 2], [3, 4, 5]]
    assert R.chunk_fixed(range(3), 8, 2) == [[0, 1, 2]]
    assert R.chunk_fixed([], 4, 1) == []


@pytest.mark.parametrize("size,overlap", [(4, 4), (4, 5), (4, -1)])
def test_chunk_fixed_rejects_bad_overlap(size, overlap):
    with pytest.raises(ValueError):
        R.chunk_fixed(range(10), size, overlap)


def test_chunk_fixed_properties():
    rng = random.Random(0)
    for _ in range(200):
        n, size = rng.randint(1, 60), rng.randint(1, 12)
        overlap = rng.randint(0, size - 1)
        toks = list(range(n))
        ch = R.chunk_fixed(toks, size, overlap)
        assert all(1 <= len(c) <= size for c in ch)
        assert ch[0][0] == 0 and ch[-1][-1] == n - 1                    # covers start and tail
        for a, b in zip(ch, ch[1:]):
            assert b[0] == a[0] + size - overlap                           # stride = size - overlap
            assert len(set(a) & set(b)) == overlap
        rebuilt = list(ch[0])
        for b in ch[1:]:
            rebuilt += [t for t in b if t > rebuilt[-1]]
        assert rebuilt == toks


def test_chunk_recursive_prefers_paragraphs():
    text = "aaaa\n\nbbbb\n\ncccc"
    assert R.chunk_recursive(text, 12) == ["aaaa\n\nbbbb\n\n", "cccc"]
    assert R.chunk_recursive(text, 100) == [text]
    assert R.chunk_recursive("", 10) == []


def test_chunk_recursive_falls_back_to_sentences_then_hard_cut():
    s = "One two three. Four five six. Seven."
    assert R.chunk_recursive(s, 15) == ["One two three. ", "Four five six. ", "Seven."]
    assert R.chunk_recursive("abcdefghij", 4) == ["abcd", "efgh", "ij"]


def test_chunk_recursive_is_lossless_and_bounded():
    rng = random.Random(1)
    words = ["alpha", "be", "gamma", "delta.", "epsilonzeta", "\n", "\n\n", "x"]
    for _ in range(200):
        text = " ".join(rng.choice(words) for _ in range(rng.randint(0, 60)))
        m = rng.randint(5, 40)
        ch = R.chunk_recursive(text, m)
        assert "".join(ch) == text
        assert all(0 < len(c) <= m for c in ch)


# ------------------------------------------------------------------ BM25
DOCS = [["the", "cat", "sat"], ["the", "dog", "sat", "down"], ["a", "cat", "and", "a", "dog"]]


def test_bm25_matches_hand_computation():
    bm = R.BM25(DOCS)                                   # k1 = 1.5, b = 0.75, avgdl = 4
    idf_cat = math.log(1 + (3 - 2 + 0.5) / (2 + 0.5))   # cat is in 2 of 3 docs
    d0 = idf_cat * 1 * 2.5 / (1 + 1.5 * (0.25 + 0.75 * 3 / 4))
    d2 = idf_cat * 1 * 2.5 / (1 + 1.5 * (0.25 + 0.75 * 5 / 4))
    np.testing.assert_allclose(bm.scores(["cat"]), [d0, 0.0, d2], rtol=1e-12)
    np.testing.assert_allclose(bm.scores(["cat", "cat"]), 2 * bm.scores(["cat"]))  # duplicates count
    assert bm.scores(["zebra"]).tolist() == [0.0, 0.0, 0.0]


def test_bm25_rare_terms_win_and_b_controls_length():
    bm = R.BM25(DOCS)
    assert bm.idf("down") > bm.idf("the") > 0          # rare term: bigger idf; never negative
    assert bm.search(["the", "down"], 2)[0] == 1
    long_docs = [["cat"], ["cat"] + ["filler"] * 9]
    assert R.BM25(long_docs, b=0.75).search(["cat"], 2) == [0, 1]       # short doc wins
    s = R.BM25(long_docs, b=0.0).scores(["cat"])
    assert math.isclose(s[0], s[1])                                      # b = 0: no length normalization
    assert R.BM25(DOCS).search(["sat"], 3)[:2] == [0, 1]                 # ties / near-ties: stable order


# ------------------------------------------------------------------ dense
def test_dense_search_matches_brute_force():
    rng = np.random.default_rng(0)
    D, q = rng.normal(size=(200, 16)), rng.normal(size=16)
    ids, sims = R.dense_search(q, D, 5)
    brute = [D[i] @ q / np.linalg.norm(D[i]) / np.linalg.norm(q) for i in range(200)]
    assert ids == list(np.argsort(brute)[::-1][:5])
    np.testing.assert_allclose(sims, sorted(brute, reverse=True)[:5], rtol=1e-10)


def test_normalize_keeps_zero_rows_finite():
    X = R.normalize(np.array([[3.0, 4.0], [0.0, 0.0]]))
    np.testing.assert_allclose(X, [[0.6, 0.8], [0.0, 0.0]])


# ------------------------------------------------------------------ fusion + diversity
def test_rrf_hand_example():
    fused = R.rrf([[1, 2, 3], [3, 1, 4]], k=60)
    assert [d for d, _ in fused] == [1, 3, 2, 4]
    assert math.isclose(dict(fused)[1], 1 / 61 + 1 / 62)
    assert math.isclose(dict(fused)[4], 1 / 63)


def test_rrf_rewards_agreement_but_keeps_each_retrievers_best():
    keyword = [7, 1, 2, 3, 4]          # BM25 nails the exact error code in doc 7
    semantic = [9, 2, 1, 4, 3]         # dense search nails the paraphrase in doc 9
    # k = 60: a doc both retrievers found (even at rank 4-5) beats a doc only one of them found
    assert [d for d, _ in R.rrf([keyword, semantic])] == [1, 2, 3, 4, 7, 9]
    # small k: the top ranks dominate, so each retriever's single best moves up
    assert [d for d, _ in R.rrf([keyword, semantic], k=1)] == [1, 2, 7, 9, 3, 4]


def _mmr_docs():
    q = np.array([1.0, 0.0, 0.0])
    D = np.array([[0.9, math.sqrt(1 - 0.81), 0.0],    # 0: most relevant
                  [0.88, 0.47, 0.06],                  # 1: near-duplicate of 0
                  [0.8, -0.6, 0.0],                    # 2: relevant and different
                  [0.0, 0.0, 1.0]])                    # 3: irrelevant
    return q, D


def test_mmr_skips_near_duplicates():
    q, D = _mmr_docs()
    assert R.mmr(q, D, 2, lam=0.5) == [0, 2]


def test_mmr_with_lambda_one_is_dense_search():
    q, D = _mmr_docs()
    assert R.mmr(q, D, 3, lam=1.0) == R.dense_search(q, D, 3)[0] == [0, 1, 2]


# ------------------------------------------------------------------ metrics
def test_recall_and_mrr():
    assert math.isclose(R.recall_at_k([5, 3, 9, 1], {3, 1, 7}, 2), 1 / 3)
    assert math.isclose(R.recall_at_k([5, 3, 9, 1], {3, 1, 7}, 4), 2 / 3)
    assert R.recall_at_k([1, 2], set(), 2) == 0.0
    assert math.isclose(R.mrr([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [{2}, {9}, {7}]), (1 / 2 + 0 + 1) / 3)


def test_ndcg_hand_example():
    gains = {1: 3, 2: 2, 3: 0}
    dcg = 0 / math.log2(2) + 7 / math.log2(3) + 3 / math.log2(4)
    idcg = 7 / math.log2(2) + 3 / math.log2(3)
    assert math.isclose(R.ndcg_at_k([3, 1, 2], gains, 3), dcg / idcg)
    assert math.isclose(R.ndcg_at_k([1, 2, 3], gains, 3), 1.0)
    assert R.ndcg_at_k([1, 2], {}, 2) == 0.0


def test_average_precision():
    assert math.isclose(R.average_precision([1, 0, 1, 0, 1]), (1 + 2 / 3 + 3 / 5) / 3)
    assert R.average_precision([0, 0]) == 0.0
    assert R.average_precision([1, 1, 0]) == 1.0
