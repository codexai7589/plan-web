"""Phase 2, week 75: graph neural networks (CS224W). Dense adjacency matrices A (n, n), 0/1, symmetric unless
noted, no self-loops; node features H (n, d). GCN, GraphSAGE (mean), GAT and GIN layers; every one is
permutation-equivariant. PageRank by power iteration, and 1-WL color refinement: the test that bounds what
message-passing GNNs can tell apart.
"""
import numpy as np


def relu(x):
    """max(x, 0)."""
    raise NotImplementedError


def normalized_adjacency(A):
    """GCN's renormalized adjacency: D̃^{-1/2} (A + I) D̃^{-1/2}, D̃ = the degrees of A + I."""
    raise NotImplementedError


def gcn_layer(A_hat, H, W, act=True):
    """relu(A_hat H W), or A_hat H W when act is False."""
    raise NotImplementedError


def sage_mean_layer(A, H, W_self, W_neigh):
    """GraphSAGE with the mean aggregator: relu(H W_self + mean_{j in N(i)} h_j W_neigh); isolated nodes get a
    zero neighbor mean."""
    raise NotImplementedError


def gat_attention(A, H, W, a, slope=0.2):
    """GAT attention coefficients. z = H W (n, d'); e_ij = leaky_relu(a[:d']·z_i + a[d':]·z_j, slope) for
    j in N(i) ∪ {i}; alpha_i = softmax of e_i over those j (0 elsewhere). Returns alpha (n, n)."""
    raise NotImplementedError


def gat_layer(A, H, W, a):
    """One GAT head without the nonlinearity: gat_attention(A, H, W, a) @ (H W)."""
    raise NotImplementedError


def gin_layer(A, H, eps, mlp):
    """GIN: mlp((1 + eps) H + A H). Sum aggregation is what makes it as powerful as 1-WL."""
    raise NotImplementedError


def pagerank(A, d=0.85, tol=1e-12, max_iter=1000):
    """PageRank for a directed graph, A[i, j] = 1 for an edge i -> j. Rows of A divided by out-degree give the
    transition matrix; dangling nodes (no out-edges) jump uniformly. Iterate r = (1-d)/n + d (r M) from the
    uniform vector until the L1 change < tol. Returns r (sums to 1)."""
    raise NotImplementedError


def wl_colors(As, n_iters=3):
    """1-WL color refinement run jointly on a list of graphs (so colors are comparable). Start every node at
    color 0. Each iteration, a node's signature is (its color, the sorted tuple of its neighbors' colors); map the
    distinct signatures over all graphs, sorted, to 0, 1, 2, ... Returns a list of color arrays, one per graph."""
    raise NotImplementedError


def wl_same(A1, A2, n_iters=3):
    """True if 1-WL cannot distinguish the two graphs: equal color histograms after refinement."""
    raise NotImplementedError
