"""M7 W1 applied track: approximate nearest-neighbour search, the inside of every vector database (NumPy).

IVF (cluster the data, scan only a few clusters), PQ (compress each vector to m bytes; distances by
table lookup) and a navigable small-world graph (one layer of HNSW). Distances are squared L2.
Brute force gives the ground truth; recall@k is the metric.
"""
import heapq

import numpy as np


def sq_dists(A, B):
    """(n, d), (m, d) -> (n, m) squared L2 distances via ||a||^2 - 2 a.b + ||b||^2, clipped at 0."""
    raise NotImplementedError


def brute_force(X, q, k):
    """-> ids of the k rows of X nearest to q, nearest first (ties: smaller id)."""
    raise NotImplementedError


def recall_at_k(found, truth):
    """|found & truth| / |truth| for one query."""
    raise NotImplementedError


def kmeans(X, k, iters=20, seed=0):
    """Lloyd's algorithm. Init: the rows np.random.default_rng(seed).choice(n, k, replace=False).
    Each iteration: assign every point to its nearest centroid (ties: smaller id), then move each
    centroid to the mean of its points (an empty cluster keeps its centroid).
    -> (centroids (k, d) float64, assignment (n,) int)."""
    raise NotImplementedError


class IVF:
    """Inverted-file index: k-means the data into nlist cells; a query scans only the nprobe cells whose
    centroids are nearest. self.last_scanned = how many vectors the last search computed distances for."""

    def __init__(self, nlist, seed=0):
        raise NotImplementedError

    def train(self, X, iters=20):
        """Fit the centroids with kmeans(X, nlist, iters, seed)."""
        raise NotImplementedError

    def add(self, X):
        """Store the vectors (ids 0..n-1 in order) and put each id in the list of its nearest centroid:
        self.lists[c] = int array of ids, ascending."""
        raise NotImplementedError

    def search(self, q, k, nprobe=1):
        """Exact distances inside the nprobe nearest cells only. -> (ids, dists) of the k best found
        (fewer if those cells hold fewer than k vectors), nearest first, ties by smaller id."""
        raise NotImplementedError


class PQ:
    """Product quantization: split d dims into m sub-vectors of d // m dims, k-means each subspace into
    ks centroids, and store a vector as m small integers (1 byte each when ks <= 256)."""

    def __init__(self, m, ks=256, seed=0):
        raise NotImplementedError

    def train(self, X, iters=20):
        """codebooks[j] = kmeans(X[:, j*ds:(j+1)*ds], ks, iters, seed + j) centroids, ds = d // m."""
        raise NotImplementedError

    def encode(self, X):
        """-> codes (n, m) uint8: the nearest centroid of each sub-vector."""
        raise NotImplementedError

    def decode(self, codes):
        """-> (n, d) reconstruction: the chosen centroids, concatenated."""
        raise NotImplementedError

    def adc_table(self, q):
        """Asymmetric distance computation: T (m, ks) with T[j, c] = ||q_j - codebooks[j, c]||^2."""
        raise NotImplementedError

    def search(self, q, codes, k):
        """Approximate distance of q to every code = sum_j T[j, codes[i, j]] (m lookups, no decoding).
        -> (ids, approx dists) of the k smallest, ties by smaller id."""
        raise NotImplementedError


def pq_rerank(pq, X, q, codes, k, shortlist):
    """The refine step of IVF-PQ / ScaNN: take the `shortlist` best ids by PQ distance, recompute exact
    distances to the original vectors X for those only, and return the k best ids, nearest first."""
    raise NotImplementedError


class NSW:
    """Navigable small world graph (one HNSW layer). Insert points in order; a new point links to the M
    nearest points that search() finds in the graph built so far (with ef = ef_construction; the first
    point has no links). Links are undirected; a node that ends up with more than max_links = 2 * M
    neighbours keeps only its max_links nearest. self.links[i] = list of neighbour ids.
    self.last_visited = number of distance computations in the last search."""

    def __init__(self, M=8, ef_construction=32):
        raise NotImplementedError

    def _d(self, q, i):
        """Squared L2 distance from q to node i."""
        raise NotImplementedError

    def add(self, X):
        """Insert every row of X (ids 0..n-1) as described in the class docstring."""
        raise NotImplementedError

    def _search(self, q, k, ef, entry, n_nodes):
        """search() restricted to nodes with id < n_nodes (add() uses it while the graph is being built).
        Also sets self.last_visited."""
        raise NotImplementedError

    def search(self, q, k, ef=32, entry=0):
        """Best-first search from `entry`. Keep a min-heap of candidates and the ef best results seen.
        Pop the nearest candidate; stop when results are full and it is farther than the worst result;
        otherwise visit its unvisited neighbours and push each one that beats the worst result (or any,
        while results has fewer than ef). -> (ids, dists) of the k best results, nearest first."""
        raise NotImplementedError
