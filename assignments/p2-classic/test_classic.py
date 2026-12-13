import numpy as np
import pytest

import classic as C


def test_kernels():
    rng = np.random.default_rng(0)
    X = rng.normal(size=(6, 3))
    np.testing.assert_allclose(C.linear_kernel(X, X), X @ X.T)
    K = C.rbf_kernel(X, X, 0.5)
    np.testing.assert_allclose(np.diag(K), 1)
    assert np.linalg.eigvalsh(K).min() > -1e-10                       # a valid (PSD) kernel
    assert K[0, 1] == pytest.approx(np.exp(-0.5 * np.sum((X[0] - X[1]) ** 2)))


def test_linear_svm_finds_the_max_margin():
    X = np.array([[2.0, 2.0], [3.0, 3.0], [3.0, 1.0], [-1.0, -1.0], [-2.0, -1.0], [0.0, -2.0]])
    y = np.array([1.0, 1, 1, -1, -1, -1])
    a, b = C.smo_simplified(X, y, 10.0, C.linear_kernel, np.random.default_rng(1))
    f = C.svm_decision(X, y, a, b, C.linear_kernel, X)
    assert np.all(y * f > 0.99)                                        # separable: every margin >= 1
    sv = a > 1e-4
    np.testing.assert_allclose(y[sv] * f[sv], 1, atol=0.02)            # support vectors sit on the margin
    assert abs((a * y).sum()) < 1e-8                                   # the dual constraint sum a_i y_i = 0
    w = (a * y) @ X
    np.testing.assert_allclose(w / np.linalg.norm(w), [1, 1] / np.sqrt(2), atol=0.02)


def test_rbf_svm_solves_circles():
    rng = np.random.default_rng(2)
    X = rng.uniform(-1, 1, (150, 2))
    y = np.where((X ** 2).sum(1) < 0.4, 1.0, -1.0)
    k = lambda A, B: C.rbf_kernel(A, B, 4.0)
    a, b = C.smo_simplified(X, y, 10.0, k, rng)
    Xt = rng.uniform(-1, 1, (300, 2)); yt = np.where((Xt ** 2).sum(1) < 0.4, 1.0, -1.0)
    assert np.mean(np.sign(C.svm_decision(X, y, a, b, k, Xt)) == yt) > 0.9
    al, bl = C.smo_simplified(X, y, 10.0, C.linear_kernel, rng)
    assert np.mean(np.sign(C.svm_decision(X, y, al, bl, C.linear_kernel, Xt)) == yt) < 0.8


def test_gda():
    rng = np.random.default_rng(3)
    S = np.array([[1.0, 0.5], [0.5, 1.0]])
    y = (rng.random(4000) < 0.3).astype(int)
    X = np.where(y[:, None] == 1, [2.0, 1.0], [0.0, 0.0]) + rng.multivariate_normal([0, 0], S, 4000)
    params = C.gda_fit(X, y)
    phi, mu0, mu1, Sig = params
    assert phi == pytest.approx(y.mean())
    np.testing.assert_allclose(mu1, [2, 1], atol=0.1); np.testing.assert_allclose(Sig, S, atol=0.1)
    p = C.gda_proba(params, X)
    # Bayes' rule directly, with the full Gaussian densities
    def dens(m):
        D = X - m
        return np.exp(-0.5 * np.sum(D @ np.linalg.inv(Sig) * D, 1))
    direct = phi * dens(mu1) / (phi * dens(mu1) + (1 - phi) * dens(mu0))
    np.testing.assert_allclose(p, direct, rtol=1e-8)
    assert np.mean((p > 0.5) == y) > 0.85


def test_naive_bayes():
    X = np.array([[1, 1, 0], [1, 0, 0], [1, 1, 1], [0, 0, 1], [0, 1, 1], [0, 0, 0]])
    y = np.array([1, 1, 1, 0, 0, 0])
    phi_y, p0, p1 = C.nb_fit(X, y)
    np.testing.assert_allclose(p1, [4 / 5, 3 / 5, 2 / 5]); np.testing.assert_allclose(p0, [1 / 5, 2 / 5, 3 / 5])
    p = C.nb_predict_proba((phi_y, p0, p1), np.array([[1, 0, 0], [0, 0, 1]]))
    np.testing.assert_allclose(p, [24 / 30, 4 / 40])   # by hand: (4/5·2/5·3/5) / (that + 1/5·3/5·2/5) = 24/30
    big = np.ones((1, 2000), dtype=int)                                # thousands of features: no underflow
    prm = C.nb_fit(np.vstack([big, 0 * big]), np.array([1, 0]))
    assert np.isfinite(C.nb_predict_proba(prm, big)).all()


def test_pca():
    rng = np.random.default_rng(4)
    X = rng.normal(size=(500, 3)) @ np.diag([3.0, 1.0, 0.1]) @ np.linalg.qr(rng.normal(size=(3, 3)))[0]
    comps, ratio, scores, mu = C.pca_svd(X, 3)
    np.testing.assert_allclose(comps @ comps.T, np.eye(3), atol=1e-10)
    assert ratio[0] > 0.85 and np.all(np.diff(ratio) <= 0)
    w, V = np.linalg.eigh(np.cov(X.T, bias=True))
    assert abs(comps[0] @ V[:, -1]) == pytest.approx(1)              # = the top eigenvector of the covariance
    np.testing.assert_allclose(scores @ comps + mu, X, atol=1e-10)     # all components: lossless


def test_fastica_unmixes_signals():
    rng = np.random.default_rng(5)
    t = np.linspace(0, 8, 2000)
    S = np.c_[np.sin(3 * t), np.sign(np.sin(5 * t)), rng.laplace(size=2000)]
    X = S @ rng.normal(size=(3, 3)).T
    Z, _ = C.whiten(X)
    np.testing.assert_allclose(np.cov(Z.T, bias=True), np.eye(3), atol=1e-10)
    est = C.fastica(X, 3, rng)
    corr = np.abs(np.corrcoef(est.T, S.T)[:3, 3:])
    assert np.all(corr.max(0) > 0.95)                                  # each source found (up to sign and order)


def test_gmm_em():
    rng = np.random.default_rng(6)
    X = np.vstack([rng.multivariate_normal([0, 0], [[1, 0.8], [0.8, 1]], 300),
                   rng.multivariate_normal([5, 5], np.eye(2) * 0.5, 200)])
    w, means, covs, ll = C.gmm_em(X, 2, rng, n_iter=60)
    assert np.all(np.diff(ll) > -1e-6)                                 # EM never decreases the likelihood
    order = np.argsort(means[:, 0])
    np.testing.assert_allclose(means[order], [[0, 0], [5, 5]], atol=0.2)
    np.testing.assert_allclose(w[order], [0.6, 0.4], atol=0.03)
    np.testing.assert_allclose(covs[order[0]], [[1, 0.8], [0.8, 1]], atol=0.2)
    std = C.gaussian_logpdf(np.zeros((1, 2)), np.zeros(2), np.eye(2))
    assert std[0] == pytest.approx(-np.log(2 * np.pi))
