import numpy as np
import pytest

import gnn as G


def cycle(n):
    A = np.zeros((n, n))
    for i in range(n):
        A[i, (i + 1) % n] = A[(i + 1) % n, i] = 1
    return A


def random_graph(n, p, rng):
    A = np.triu((rng.random((n, n)) < p).astype(float), 1)
    return A + A.T


def test_normalized_adjacency():
    A = np.array([[0, 1.0], [1.0, 0]])
    np.testing.assert_allclose(G.normalized_adjacency(A), [[0.5, 0.5], [0.5, 0.5]])
    rng = np.random.default_rng(0)
    Ah = G.normalized_adjacency(random_graph(10, 0.3, rng))
    np.testing.assert_allclose(Ah, Ah.T)
    assert np.abs(np.linalg.eigvalsh(Ah)).max() <= 1 + 1e-12            # no blow-up when stacking layers


def test_layers_are_permutation_equivariant():
    rng = np.random.default_rng(1)
    A, H = random_graph(9, 0.35, rng), rng.normal(size=(9, 4))
    P = np.eye(9)[rng.permutation(9)]
    Ap, Hp = P @ A @ P.T, P @ H
    W, W2, a = rng.normal(size=(4, 3)), rng.normal(size=(4, 3)), rng.normal(size=6)
    mlp = lambda X: np.tanh(X @ W)
    pairs = [
        (G.gcn_layer(G.normalized_adjacency(Ap), Hp, W), G.gcn_layer(G.normalized_adjacency(A), H, W)),
        (G.sage_mean_layer(Ap, Hp, W, W2), G.sage_mean_layer(A, H, W, W2)),
        (G.gat_layer(Ap, Hp, W, a), G.gat_layer(A, H, W, a)),
        (G.gin_layer(Ap, Hp, 0.1, mlp), G.gin_layer(A, H, 0.1, mlp)),
    ]
    for permuted, original in pairs:
        np.testing.assert_allclose(permuted, P @ original, atol=1e-12)


def test_sage_and_gat_details():
    A = np.array([[0, 1.0, 1.0], [1.0, 0, 0], [1.0, 0, 0]]); A3 = np.zeros((4, 4)); A3[:3, :3] = A
    H = np.array([[1.0], [2.0], [4.0], [8.0]]); I = np.eye(1)
    np.testing.assert_allclose(G.sage_mean_layer(A3, H, 0 * I, I)[:, 0], [3, 1, 1, 0])   # node 3 is isolated
    rng = np.random.default_rng(2)
    alpha = G.gat_attention(A3, rng.normal(size=(4, 2)), rng.normal(size=(2, 2)), rng.normal(size=4))
    np.testing.assert_allclose(alpha.sum(1), 1)
    assert alpha[1, 2] == 0 and alpha[3, 3] == pytest.approx(1)                        # only neighbors and self


def test_gcn_smoothing_helps_on_a_community_graph():
    rng = np.random.default_rng(3)
    n = 200; y = np.repeat([0, 1], n // 2)
    P = np.where(y[:, None] == y[None, :], 0.1, 0.01)
    A = np.triu((rng.random((n, n)) < P).astype(float), 1); A = A + A.T
    X = (2 * y - 1)[:, None] * 0.5 + rng.normal(size=(n, 1))
    Ah = G.normalized_adjacency(A)
    acc = lambda F: np.mean((F[:, 0] > 0) == (y == 1))
    assert acc(Ah @ Ah @ X) > acc(X) + 0.2                               # neighbors average the noise away


def test_pagerank():
    r = G.pagerank(cycle(5))
    np.testing.assert_allclose(r, 0.2)
    star = np.zeros((5, 5)); star[1:, 0] = 1                              # everyone links to node 0; 0 is dangling
    r = G.pagerank(star)
    assert r.sum() == pytest.approx(1) and r.argmax() == 0
    np.testing.assert_allclose(r[1:], r[1])


def test_wl_limits():
    two_triangles = np.zeros((6, 6)); two_triangles[:3, :3] = cycle(3); two_triangles[3:, 3:] = cycle(3)
    assert G.wl_same(cycle(6), two_triangles)                             # 1-WL (and so GIN) cannot tell these apart
    path = np.zeros((4, 4))
    for i in range(3):
        path[i, i + 1] = path[i + 1, i] = 1
    star = np.zeros((4, 4)); star[0, 1:] = star[1:, 0] = 1
    assert not G.wl_same(path, star)
    rng = np.random.default_rng(4)
    A = random_graph(8, 0.4, rng); p = rng.permutation(8)
    assert G.wl_same(A, A[np.ix_(p, p)])                                  # isomorphic graphs always match
    mlp = lambda X: X
    h1 = G.gin_layer(cycle(6), np.ones((6, 1)), 0.0, mlp).sum()
    h2 = G.gin_layer(two_triangles, np.ones((6, 1)), 0.0, mlp).sum()
    assert h1 == h2
