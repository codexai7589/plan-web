import math

import numpy as np
import pytest

import recsys as R


def test_als_recovers_planted_low_rank_matrix():
    rng = np.random.default_rng(0)
    n, m, k = 60, 40, 3
    truth = rng.normal(size=(n, k)) @ rng.normal(size=(k, m))
    mask = (rng.random((n, m)) < 0.5).astype(float)
    U, V = R.als(truth * mask, mask, k, reg=1e-3, iters=30, rng=np.random.default_rng(1))
    pred = U @ V.T
    held_out = mask == 0
    rmse = np.sqrt(np.mean((pred[held_out] - truth[held_out]) ** 2))
    assert rmse < 0.05 * truth.std()


def test_sample_negatives_excludes_positives_and_follows_popularity():
    rng = np.random.default_rng(2)
    pop = np.array([1000, 1, 1, 1, 100, 100])
    counts = np.zeros(6)
    for _ in range(300):
        neg = R.sample_negatives({0, 5}, 6, 2, rng, popularity=pop)
        assert len(set(neg)) == 2 and not ({0, 5} & set(neg.tolist()))
    for _ in range(6000):
        counts[R.sample_negatives({0, 5}, 6, 1, rng, popularity=pop)] += 1
    assert counts[0] == counts[5] == 0
    assert 20 < counts[4] / counts[1] < 45             # weight ratio 100**0.75 / 1 = 31.6
    neg = R.sample_negatives({1}, 4, 3, rng)           # uniform: everything but item 1
    assert sorted(neg.tolist()) == [0, 2, 3]


def test_in_batch_softmax_loss_and_gradients():
    rng = np.random.default_rng(3)
    U, V = rng.normal(size=(5, 4)), rng.normal(size=(5, 4))
    logq = np.log(rng.dirichlet(np.ones(5)))
    loss, dU, dV = R.in_batch_softmax(U, V, logq, temperature=0.5)
    logits = U @ V.T / 0.5 - logq
    ref = np.mean(np.log(np.exp(logits).sum(1)) - np.diag(logits))
    assert loss == pytest.approx(ref, rel=1e-6)
    eps = 1e-6
    for M, dM, which in ((U, dU, 0), (V, dV, 1)):
        num = np.zeros_like(M)
        for idx in np.ndindex(M.shape):
            Mp, Mm = M.copy(), M.copy()
            Mp[idx] += eps
            Mm[idx] -= eps
            args_p = (Mp, V) if which == 0 else (U, Mp)
            args_m = (Mm, V) if which == 0 else (U, Mm)
            num[idx] = (R.in_batch_softmax(*args_p, logq, 0.5)[0] - R.in_batch_softmax(*args_m, logq, 0.5)[0]) / (2 * eps)
        np.testing.assert_allclose(dM, num, rtol=1e-4, atol=1e-7)


def test_logq_correction_raises_popular_positive_probability():
    U = np.eye(3)
    V = np.eye(3)
    hot = np.log(np.array([0.98, 0.01, 0.01]))         # item 0 is a frequent in-batch negative
    plain, _, _ = R.in_batch_softmax(U, V)
    corrected, _, _ = R.in_batch_softmax(U, V, logq=hot)
    assert plain == pytest.approx(np.log(1 + 2 * np.exp(-1)) , rel=1e-6)
    assert corrected != pytest.approx(plain)


def test_bpr_is_bradley_terry():
    u = np.array([[1.0, 0.0]])
    assert R.bpr_loss(u, np.array([[2.0, 0.0]]), np.array([[0.0, 0.0]])) == pytest.approx(math.log1p(math.exp(-2)))
    assert R.bpr_loss(u, np.zeros((1, 2)), np.zeros((1, 2))) == pytest.approx(math.log(2))
    big = R.bpr_loss(u * 1000, np.array([[0.0, 0.0]]), np.array([[1.0, 0.0]]))
    assert big == pytest.approx(1000.0)                # stable for large margins


def test_hash_bucket_is_stable_and_in_range():
    b = [R.hash_bucket(f"user_{i}", 1000) for i in range(5000)]
    assert all(0 <= x < 1000 for x in b)
    assert R.hash_bucket("user_42", 1000) == R.hash_bucket("user_42", 1000)
    assert len(set(b)) > 900                           # spreads out
    assert R.hash_bucket(12345, 97) == int("".join(__import__("hashlib").md5(b"12345").hexdigest()), 16) % 97


def test_dot_interactions_dlrm():
    rng = np.random.default_rng(4)
    d0, e1, e2 = (rng.normal(size=(2, 3)) for _ in range(3))
    out = R.dot_interactions(d0, [e1, e2])
    assert out.shape == (2, 3 + 3)
    np.testing.assert_allclose(out[:, :3], d0)
    np.testing.assert_allclose(out[:, 3], np.sum(d0 * e1, 1))
    np.testing.assert_allclose(out[:, 4], np.sum(d0 * e2, 1))
    np.testing.assert_allclose(out[:, 5], np.sum(e1 * e2, 1))


def test_normalized_entropy_and_calibration():
    rng = np.random.default_rng(5)
    p_true = rng.uniform(0.01, 0.3, 50_000)
    y = (rng.random(50_000) < p_true).astype(float)
    assert R.normalized_entropy(y, np.full_like(p_true, y.mean())) == pytest.approx(1.0, abs=1e-9)
    assert R.normalized_entropy(y, p_true) < 0.95
    assert R.calibration(y, p_true) == pytest.approx(1.0, abs=0.03)
    assert R.calibration(y, 2 * p_true) == pytest.approx(2.0, abs=0.06)


def test_ips_removes_position_bias():
    rng = np.random.default_rng(6)
    true_ctr = {0: 0.30, 1: 0.10}
    prop = np.array([1.0, 0.5, 0.25])
    item, pos, click = [], [], []
    for _ in range(60_000):                            # item 0 is mostly shown low, item 1 mostly at the top
        it = int(rng.random() < 0.5)
        p = rng.choice(3, p=[0.1, 0.2, 0.7] if it == 0 else [0.8, 0.15, 0.05])
        item.append(it); pos.append(p)
        click.append(float(rng.random() < true_ctr[it] * prop[p]))
    est = R.ips_ctr(item, pos, click, prop)
    assert est[0] == pytest.approx(0.30, abs=0.015) and est[1] == pytest.approx(0.10, abs=0.01)
    naive0 = np.mean([c for i, c in zip(item, click) if i == 0])
    assert naive0 < 0.15                               # the raw CTR hides the better item


def test_mmr_rerank_trades_relevance_for_diversity():
    scores = np.array([1.0, 0.99, 0.5])
    emb = np.array([[1.0, 0.0], [0.999, 0.04], [0.0, 1.0]])   # items 0 and 1 are near-duplicates
    assert R.mmr_rerank(scores, emb, 2, lam=1.0) == [0, 1]
    assert R.mmr_rerank(scores, emb, 2, lam=0.5) == [0, 2]
    assert R.mmr_rerank(scores, emb, 5, lam=0.5) == [0, 2, 1]


def test_ndcg_graded():
    gains = {"a": 3, "b": 2, "c": 0, "d": 1}
    assert R.ndcg_at_k(["a", "b", "d", "c"], gains, 4) == pytest.approx(1.0)
    worst = R.ndcg_at_k(["c", "d", "b", "a"], gains, 4)
    assert 0 < worst < 0.7
    dcg = (2 ** 2 - 1) / math.log2(2) + (2 ** 3 - 1) / math.log2(3)
    idcg = (2 ** 3 - 1) / math.log2(2) + (2 ** 2 - 1) / math.log2(3)
    assert R.ndcg_at_k(["b", "a", "x"], gains, 2) == pytest.approx(dcg / idcg)
    assert R.ndcg_at_k(["a"], {}, 3) == 0.0
