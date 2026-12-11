import numpy as np

import mlp


def test_shapes():
    p = mlp.init_params(2, 16, 3)
    assert p["W1"].shape == (2, 16) and p["b1"].shape == (16,)
    assert p["W2"].shape == (16, 3) and p["b2"].shape == (3,)
    logits, _ = mlp.forward(p, np.zeros((7, 2)))
    assert logits.shape == (7, 3)


def test_gradient_check():
    rng = np.random.default_rng(1)
    X = rng.normal(size=(6, 2))
    y = np.array([0, 1, 2, 1, 0, 2])
    p = mlp.init_params(2, 5, 3, seed=1)
    p = {k: v.astype(np.float64) for k, v in p.items()}
    loss, g = mlp.loss_and_grads(p, X, y)
    h = 1e-6
    for k in p:
        it = np.nditer(p[k], flags=["multi_index"])
        for _ in it:
            i = it.multi_index
            old = p[k][i]
            p[k][i] = old + h; lp = mlp.loss_and_grads(p, X, y)[0]
            p[k][i] = old - h; lm = mlp.loss_and_grads(p, X, y)[0]
            p[k][i] = old
            fd = (lp - lm) / (2 * h)
            assert abs(g[k][i] - fd) < 1e-6 + 1e-4 * abs(fd), f"{k}{i}: {g[k][i]} vs {fd}"


def test_trains_on_spiral():
    X, y = mlp.make_spiral()
    p = mlp.train(X, y)
    logits, _ = mlp.forward(p, X)
    assert (logits.argmax(1) == y).mean() > 0.9
