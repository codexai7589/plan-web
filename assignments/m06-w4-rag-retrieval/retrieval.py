"""M6 W4 applied track: the retrieval half of RAG, from scratch (NumPy + the standard library).

Chunking -> sparse (BM25) and dense (cosine) retrieval -> fusion (RRF) -> diversity (MMR) -> the
metrics you report (recall@k, MRR, nDCG@k, average precision). No vector database, no framework:
every one of them does exactly this underneath.

Conventions: a "ranking" is a list of doc ids, best first. Ties in a score sort go to the smaller
doc index (use a stable sort on -score).
"""
import math
from collections import Counter

import numpy as np


# ------------------------------------------------------------------ chunking
def chunk_fixed(tokens, size, overlap):
    """Sliding-window chunks of `size` tokens; consecutive chunks share `overlap` tokens.

    The stride is size - overlap (NOT overlap). Chunk i starts at i * stride. Stop after the first
    chunk that reaches the end of `tokens`, so the tail is always included and no chunk is empty.
    [] -> []. A sequence no longer than `size` -> one chunk.
    Raise ValueError unless 0 <= overlap < size.
    Example: tokens 0..9, size 4, overlap 1 -> [0,1,2,3], [3,4,5,6], [6,7,8,9]."""
    raise NotImplementedError


def _split_keep(text, sep):
    raise NotImplementedError


def chunk_recursive(text, max_len, seps=("\n\n", "\n", ". ", " ")):
    """Split `text` into chunks of at most `max_len` characters, cutting at the coarsest separator.

    Lossless: "".join(chunks) == text. Each separator stays at the END of the piece before it.
    1. len(text) <= max_len -> [text] ("" -> []).
    2. No separators left -> hard cut into max_len-character slices.
    3. Otherwise split on seps[0] (keeping the separator), chunk every piece longer than max_len
       recursively with seps[1:], then merge consecutive pieces greedily, left to right, while the
       merged chunk stays <= max_len."""
    raise NotImplementedError


# ------------------------------------------------------------------ sparse retrieval
class BM25:
    """Okapi BM25 over pre-tokenized documents (lists of strings)."""

    def __init__(self, docs, k1=1.5, b=0.75):
        """Store, for every doc, its term counts and length; the average doc length; and for every
        term its document frequency n(t) (number of docs containing it)."""
        raise NotImplementedError

    def idf(self, term):
        """ln(1 + (N - n + 0.5) / (n + 0.5)): always positive, 0-doc terms get the largest value."""
        raise NotImplementedError

    def scores(self, query):
        """-> float64 array (N,): sum over query tokens (duplicates count) of
        idf(t) * tf * (k1 + 1) / (tf + k1 * (1 - b + b * len_d / avgdl)); a term absent from d adds 0."""
        raise NotImplementedError

    def search(self, query, k):
        """-> ranking: the ids of the k best docs, best first (ties: smaller id first)."""
        raise NotImplementedError


# ------------------------------------------------------------------ dense retrieval
def normalize(X, eps=1e-12):
    """Rows scaled to unit L2 norm; an all-zero row stays zero (divide by max(norm, eps))."""
    raise NotImplementedError


def dense_search(q, D, k):
    """Cosine similarity of query q (d,) against every row of D (N, d).
    -> (ids, sims): the k most similar, best first (ties: smaller id first)."""
    raise NotImplementedError


# ------------------------------------------------------------------ fusion + diversity
def rrf(rankings, k=60):
    """Reciprocal Rank Fusion. Each ranking is a list of doc ids, best first. A doc at 1-based rank r
    in a ranking gets 1 / (k + r) from it; sum over rankings (a missing doc gets 0 from that ranking).
    -> list of (doc, score) sorted by score descending, ties by smaller doc id."""
    raise NotImplementedError


def mmr(q, D, k, lam=0.5):
    """Maximal Marginal Relevance with cosine similarity. Pick the doc most similar to q first; then
    repeatedly pick the unpicked doc maximizing lam * sim(q, d) - (1 - lam) * max_{s picked} sim(d, s)
    (ties: smaller id). -> list of k ids in pick order. lam = 1 is plain dense search."""
    raise NotImplementedError


# ------------------------------------------------------------------ metrics
def recall_at_k(ranking, relevant, k):
    """Fraction of the relevant ids that appear in ranking[:k]. No relevant ids -> 0.0."""
    raise NotImplementedError


def mrr(rankings, relevant_sets):
    """Mean over queries of 1 / (1-based rank of the FIRST relevant id); 0 for a query with none found."""
    raise NotImplementedError


def ndcg_at_k(ranking, gains, k):
    """Graded relevance. gains: dict id -> relevance grade (missing = 0).
    DCG@k = sum_{i=0}^{k-1} (2^g_i - 1) / log2(i + 2); nDCG = DCG / ideal DCG (the grades sorted
    descending). Ideal DCG of 0 -> 0.0."""
    raise NotImplementedError


def average_precision(flags):
    """flags: 0/1 relevance of each ranked result, best first. Mean of precision@i over the positions
    i where flags[i] == 1 (this is what RAG "context precision" measures). No relevant -> 0.0."""
    raise NotImplementedError
