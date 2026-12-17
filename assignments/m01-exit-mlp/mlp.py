"""M1 exit test. X (N, D), y (N,) ints in [0, K). Hidden layer: ReLU. Loss: mean softmax CE."""
import numpy as np


def make_spiral(n_per_class=100, k=3, seed=0):
    """Given (not part of the test). -> X (n*k, 2), y (n*k,)."""
    rng = np.random.default_rng(seed)
    X, y = [], []
    for c in range(k):
        r = np.linspace(0.0, 1, n_per_class)
        t = np.linspace(c * 4, (c + 1) * 4, n_per_class) + rng.normal(size=n_per_class) * 0.2
        X.append(np.c_[r * np.sin(t), r * np.cos(t)])
        y.append(np.full(n_per_class, c))
    return np.concatenate(X), np.concatenate(y)


def init_params(D, H, K, seed=0):
    """-> dict W1 (D, H), b1 (H,), W2 (H, K), b2 (K,). Use Kaiming init for W1."""
    raise NotImplementedError


def forward(params, X):
    """-> (logits (N, K), cache) where cache holds whatever backward needs."""
    raise NotImplementedError


def loss_and_grads(params, X, y):
    """-> (loss float, grads dict with the same keys/shapes as params). Manual backprop, no autograd."""
    raise NotImplementedError


def sgd_step(params, grads, lr):
    """In-place update. -> params."""
    raise NotImplementedError


def train(X, y, H=100, lr=1.0, steps=2000, seed=0):
    """-> trained params."""
    raise NotImplementedError
