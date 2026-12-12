import numpy as np
import pytest

import ann as A


def blobs(n, d, c, seed):
    rng = np.random.default_rng(seed)
    centers = rng.normal(0, 3, (c, d))
    return centers[rng.integers(0, c, n)] + rng.normal(0, 1, (n, d))


@pytest.fixture(scope="module")
def data():
    return blobs(4000, 32, 40, 0), blobs(30, 32, 40, 1)


def test_sq_dists_and_brute_force():
    rng = np.random.default_rng(0)
    A_, B = rng.normal(size=(5, 7)), rng.normal(size=(9, 7))
    naive = np.array([[((a - b) ** 2).sum() for b in B] for a in A_])
    np.testing.assert_allclose(A.sq_dists(A_, B), naive, atol=1e-9)
    assert (A.sq_dists(A_, A_) >= 0).all()
    assert A.brute_force(B, B[3], 1).tolist() == [3]
    X = np.array([[0.0], [2.0], [1.0], [1.0]])
    assert A.brute_force(X, np.array([1.0]), 3).tolist() == [2, 3, 0]   # ties: smaller id


def test_kmeans_init_fixed_point_and_inertia():
    X = blobs(600, 8, 6, 3)
    C0, _ = A.kmeans(X, 6, iters=0, seed=4)
    np.testing.assert_allclose(C0, X[np.random.default_rng(4).choice(600, 6, replace=False)])
    C, a = A.kmeans(X, 6, iters=50, seed=4)
    assert (a == np.argmin(A.sq_dists(X, C), axis=1)).all()
    for j in range(6):
        if (a == j).any():
            np.testing.assert_allclose(C[j], X[a == j].mean(0), atol=1e-9)
    inertia = lambda C_: A.sq_dists(X, C_).min(1).sum()
    assert inertia(C) <= inertia(C0)


def test_ivf_trades_recall_for_speed(data):
    X, Q = data
    ivf = A.IVF(32)
    ivf.train(X, iters=10)
    ivf.add(X)
    assert sorted(np.concatenate(ivf.lists).tolist()) == list(range(len(X)))   # every id in exactly one list
    for q in Q:
        truth = A.brute_force(X, q, 10)
        rec = []
        for nprobe in [1, 2, 4, 8, 32]:
            ids, d = ivf.search(q, 10, nprobe)
            rec.append(A.recall_at_k(ids, truth))
            assert (np.diff(d) >= 0).all()
        assert all(a <= b for a, b in zip(rec, rec[1:]))      # more cells probed: never worse
        assert rec[-1] == 1.0                                  # probing every cell is exact
    ivf.search(Q[0], 10, 1)
    assert ivf.last_scanned < 0.25 * len(X)


def test_pq_codes_reconstruction_and_adc(data):
    X, Q = data
    errs = {}
    for ks in (16, 64):
        pq = A.PQ(8, ks)
        pq.train(X, iters=10)
        codes = pq.encode(X)
        assert codes.shape == (len(X), 8) and codes.dtype == np.uint8 and codes.nbytes == 8 * len(X)
        errs[ks] = ((pq.decode(codes) - X) ** 2).sum(1).mean()
        ids, approx = pq.search(Q[0], codes, len(X))
        exact_to_decoded = A.sq_dists(Q[:1], pq.decode(codes))[0]
        np.testing.assert_allclose(approx, exact_to_decoded[ids], rtol=1e-9, atol=1e-9)   # ADC is exact on codes
    assert errs[64] < 0.6 * errs[16]                          # more centroids: smaller error
    assert X.nbytes / codes.nbytes == 32                       # 32 float64 = 256 bytes -> 8 bytes


def test_pq_rerank_recovers_recall(data):
    X, Q = data
    pq = A.PQ(8, 64)
    pq.train(X, iters=10)
    codes = pq.encode(X)
    plain = np.mean([A.recall_at_k(pq.search(q, codes, 10)[0], A.brute_force(X, q, 10)) for q in Q])
    rerank = np.mean([A.recall_at_k(A.pq_rerank(pq, X, q, codes, 10, 50), A.brute_force(X, q, 10)) for q in Q])
    assert rerank >= 0.6 and rerank > plain + 0.2


def test_nsw_graph_search():
    rng = np.random.default_rng(3)
    X, Q = rng.normal(size=(1500, 16)), rng.normal(size=(30, 16))
    g = A.NSW(M=8, ef_construction=40)
    g.add(X)
    assert all(1 <= len(l) <= 16 for l in g.links)
    assert all(i in g.links[j] or len(g.links[j]) == 16 for i in range(len(X)) for j in g.links[i])
    r, visited = {}, {}
    for ef in (10, 80):
        out = [g.search(q, 10, ef=ef) for q in Q]
        visited[ef] = g.last_visited
        r[ef] = np.mean([A.recall_at_k(ids, A.brute_force(X, q, 10)) for (ids, _), q in zip(out, Q)])
        assert all((np.diff(d) >= 0).all() for _, d in out)
    assert r[80] >= 0.9 and r[80] > r[10]
    assert visited[80] < 0.6 * len(X)                          # far fewer distance computations than brute force
