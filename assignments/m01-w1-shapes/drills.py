"""M1 W1 shape drills. NumPy only. Write the output shape in a comment on every line.

Notation: B batch, T time/sequence, C channels/embedding, H heads, D head dim, N/M rows, V vocab.
Every function raises NotImplementedError until you implement it.
"""
import numpy as np


def outer(a, b):
    """a (N,), b (M,) -> (N, M) with out[i, j] = a[i] * b[j]. Use broadcasting, not np.outer."""
    raise NotImplementedError


def batch_matmul(A, B):
    """A (Bt, N, K), B (Bt, K, M) -> (Bt, N, M)."""
    raise NotImplementedError


def project(x, W):
    """x (B, T, C), W (C, H) -> (B, T, H). The 'linear layer without bias' shape rule."""
    raise NotImplementedError


def row_normalize(X):
    """X (N, D) positive -> each row divided by its row sum (rows sum to 1). Use keepdims."""
    raise NotImplementedError


def center_columns(X):
    """X (N, D) -> X minus its column means (every column has mean 0)."""
    raise NotImplementedError


def pairwise_sq_dists(X, Y):
    """X (N, D), Y (M, D) -> (N, M) squared Euclidean distances. No loops.
    Hint: ||x - y||^2 = ||x||^2 - 2 x.y + ||y||^2."""
    raise NotImplementedError


def split_heads(x, n_head):
    """x (B, T, C) -> (B, n_head, T, C // n_head). Head h gets channels [h*D, (h+1)*D)."""
    raise NotImplementedError


def merge_heads(x):
    """x (B, H, T, D) -> (B, T, H * D). Inverse of split_heads."""
    raise NotImplementedError


def causal_mask(T):
    """-> (T, T) bool array, True where position j is in the FUTURE of i (j > i): those get masked."""
    raise NotImplementedError


def gather_targets(logits, idx):
    """logits (B, V), idx (B,) ints -> (B,) with out[b] = logits[b, idx[b]]. Fancy indexing, no loop."""
    raise NotImplementedError


def one_hot(idx, V):
    """idx (N,) ints in [0, V) -> (N, V) float array of 0/1."""
    raise NotImplementedError


def batched_dot(a, b):
    """a (B, D), b (B, D) -> (B,) row-wise dot products."""
    raise NotImplementedError


def bilinear(x, W, y):
    """x (B, D), W (D, E), y (B, E) -> (B,) with out[b] = x[b] @ W @ y[b]."""
    raise NotImplementedError


def attention_scores(q, k):
    """q (B, H, T, D), k (B, H, S, D) -> (B, H, T, S) raw dot products q.k (no scaling)."""
    raise NotImplementedError


def weighted_sum(w, v):
    """w (B, T, S) attention weights, v (B, S, D) values -> (B, T, D)."""
    raise NotImplementedError


def add_bias(x, b):
    """x (B, T, C), b (C,) -> x + b broadcast over B and T."""
    raise NotImplementedError


def cosine_sim_matrix(X):
    """X (N, D) -> (N, N) cosine similarities between rows."""
    raise NotImplementedError


def trace_of_product(A, B):
    """A (N, M), B (M, N) -> scalar trace(A @ B) WITHOUT forming the (N, N) product. Try einsum."""
    raise NotImplementedError


def diag_of_product(A, B):
    """A (N, M), B (M, N) -> (N,) diagonal of A @ B without forming the full product."""
    raise NotImplementedError


def sliding_windows(x, w):
    """x (T,) -> (T - w + 1, w) where row i is x[i:i+w]. Build an index array; no Python loop."""
    raise NotImplementedError


# ---- linear regression, components 1-2 -------------------------------------------------

def predict(X, w, b):
    """X (N, D), w (D, 1), b scalar -> y_hat (N, 1)."""
    raise NotImplementedError


def mse(y, y_hat):
    """y (N, 1), y_hat (N, 1) -> scalar mean squared error."""
    raise NotImplementedError
