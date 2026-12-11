import numpy as np
import torch
import torch.nn.functional as F

import norms as N

rng = np.random.default_rng(0)


def test_batchnorm_forward_matches_torch():
    x = rng.normal(2, 3, size=(8, 4))
    g, b = rng.normal(size=4), rng.normal(size=4)
    rm, rv = np.zeros(4), np.ones(4)
    out, _, rm2, rv2 = N.batchnorm_forward(x, g, b, rm.copy(), rv.copy(), momentum=0.1, train=True)
    bn = torch.nn.BatchNorm1d(4, momentum=0.1).double()
    with torch.no_grad():
        bn.weight.copy_(torch.tensor(g)); bn.bias.copy_(torch.tensor(b))
    ref = bn(torch.tensor(x)).detach().numpy()
    assert np.allclose(out, ref, atol=1e-6)
    assert np.allclose(rm2, bn.running_mean.numpy()) and np.allclose(rv2, bn.running_var.numpy())
    bn.eval()
    out_eval, _, _, _ = N.batchnorm_forward(x, g, b, rm2, rv2, train=False)
    assert np.allclose(out_eval, bn(torch.tensor(x)).detach().numpy(), atol=1e-6)


def test_batchnorm_backward_matches_autograd():
    x = rng.normal(size=(6, 3)); g = rng.normal(size=3); b = rng.normal(size=3)
    dout = rng.normal(size=(6, 3))
    out, cache, _, _ = N.batchnorm_forward(x, g, b, np.zeros(3), np.ones(3))
    dx, dg, db = N.batchnorm_backward(dout, cache)
    tx = torch.tensor(x, requires_grad=True); tg = torch.tensor(g, requires_grad=True); tb = torch.tensor(b, requires_grad=True)
    y = F.batch_norm(tx, None, None, tg, tb, training=True, eps=1e-5)
    y.backward(torch.tensor(dout))
    assert np.allclose(dx, tx.grad.numpy(), atol=1e-6)
    assert np.allclose(dg, tg.grad.numpy(), atol=1e-6) and np.allclose(db, tb.grad.numpy(), atol=1e-6)


def test_layer_and_rms_norm():
    x = torch.randn(2, 5, 8); w = torch.randn(8); bb = torch.randn(8)
    assert torch.allclose(N.layer_norm(x, w, bb), F.layer_norm(x, (8,), w, bb, 1e-5), atol=1e-5)
    assert torch.allclose(N.rms_norm(x, w), F.rms_norm(x, (8,), w, 1e-6), atol=1e-5)


def test_pca_matches_covariance_eigenvectors():
    X = rng.normal(size=(200, 5)) @ rng.normal(size=(5, 5))
    comps, evr, proj = N.pca(X, 2)
    assert comps.shape == (2, 5) and evr.shape == (2,) and proj.shape == (200, 2)
    vals, vecs = np.linalg.eigh(np.cov(X.T))
    order = vals.argsort()[::-1]
    for i in range(2):
        v = vecs[:, order[i]]
        assert np.isclose(abs(comps[i].dot(v)), 1, atol=1e-6)
    assert np.allclose(evr, vals[order[:2]] / vals.sum(), atol=1e-6)


def test_kmeans_recovers_blobs():
    centers = np.array([[0, 0], [10, 10], [-10, 10]])
    y = np.repeat(np.arange(3), 50)
    X = centers[y] + rng.normal(size=(150, 2))
    C, labels = N.kmeans(X, 3)
    assert C.shape == (3, 2) and labels.shape == (150,)
    for c in centers:
        assert np.min(np.linalg.norm(C - c, axis=1)) < 1.0
    for k in range(3):
        assert len(set(labels[y == k])) == 1
