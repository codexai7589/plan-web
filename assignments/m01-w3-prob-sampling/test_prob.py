import math

import numpy as np
import pytest

import prob as P


def rng(s=0):
    return np.random.default_rng(s)


def test_gaussian_mle_divides_by_n():
    x = np.array([1.0, 2.0, 3.0, 6.0])
    mu, var = P.gaussian_mle(x)
    assert mu == pytest.approx(3.0)
    assert var == pytest.approx(np.var(x))          # ddof=0
    assert var < np.var(x, ddof=1)


def test_normal_posterior_shrinks_toward_prior():
    x = np.array([2.0, 2.4, 1.6, 2.0])
    m, v = P.normal_posterior(x, sigma2=1.0, mu0=0.0, tau2=1.0)
    assert m == pytest.approx(8.0 / 5.0)            # (0/1 + 8/1) / (1 + 4)
    assert v == pytest.approx(1.0 / 5.0)
    m_flat, _ = P.normal_posterior(x, 1.0, 0.0, 1e12)   # flat prior -> sample mean
    assert m_flat == pytest.approx(x.mean(), abs=1e-6)
    m_strong, _ = P.normal_posterior(x, 1.0, 0.0, 1e-12)  # certain prior -> prior mean
    assert m_strong == pytest.approx(0.0, abs=1e-6)


def test_beta_binomial():
    r = P.beta_binomial(2, 2, heads=7, tails=3)
    assert (r["a"], r["b"]) == (9, 5)
    assert r["mean"] == pytest.approx(9 / 14)
    assert r["map"] == pytest.approx(8 / 12)
    assert r["mle"] == pytest.approx(0.7)
    assert P.beta_binomial(1, 1, 0, 0)["map"] is None
    assert P.beta_binomial(1, 1, 0, 0)["mle"] is None


def test_sample_exponential_inverse_cdf():
    x = P.sample_exponential(2.0, 200_000, rng(1))
    assert x.min() >= 0
    assert x.mean() == pytest.approx(0.5, rel=0.02)
    assert np.mean(x > 1.0) == pytest.approx(math.exp(-2.0), rel=0.03)   # survival function


def test_rejection_sampling_beta_2_5():
    def beta25(x):
        return np.where((x >= 0) & (x <= 1), 30 * x * (1 - x) ** 4, 0.0)
    M = 30 * 0.2 * 0.8 ** 4 + 1e-9                     # max of the pdf, at x = 1/5
    s, acc = P.rejection_sample(beta25, lambda k, r: r.random(k), lambda x: np.ones_like(x), M, 50_000, rng(2))
    assert len(s) == 50_000
    assert s.mean() == pytest.approx(2 / 7, rel=0.02)
    assert acc == pytest.approx(1 / M, rel=0.05)


def _norm_logpdf(mu, s):
    return lambda x: -0.5 * ((x - mu) / s) ** 2 - math.log(s) - 0.5 * math.log(2 * math.pi)


def test_importance_sampling_rare_event():
    true = 0.5 * math.erfc(4 / math.sqrt(2))          # P(X > 4), X ~ N(0, 1) = 3.17e-5
    est, w = P.importance_estimate(lambda x: (x > 4).astype(float), _norm_logpdf(0, 1),
                                   lambda n, r: r.normal(4, 1, n), _norm_logpdf(4, 1), 20_000, rng(3))
    assert est == pytest.approx(true, rel=0.05)
    naive = np.mean(rng(3).normal(0, 1, 20_000) > 4)
    assert naive == 0.0 or abs(naive - true) / true > 0.5   # plain Monte Carlo is hopeless here


def test_self_normalized_works_with_unnormalized_target():
    unnorm = lambda x: -0.5 * ((x - 1.0) / 0.5) ** 2 + 123.0   # N(1, 0.5^2) times a huge constant
    est, _ = P.importance_estimate(lambda x: x, unnorm, lambda n, r: r.normal(0, 2, n),
                                   _norm_logpdf(0, 2), 50_000, rng(4), self_normalized=True)
    assert est == pytest.approx(1.0, abs=0.03)


def test_effective_sample_size():
    assert P.effective_sample_size(np.ones(100)) == pytest.approx(100)
    assert P.effective_sample_size([1e6, 1, 1, 1]) == pytest.approx(1.0, abs=1e-3)


def test_reservoir_sampling_is_uniform_and_one_pass():
    n, k, trials = 20, 5, 20_000
    counts = np.zeros(n)
    r = rng(5)
    for _ in range(trials):
        s = P.reservoir_sample(iter(range(n)), k, r)    # a one-shot iterator: no len(), no second pass
        assert len(s) == k and len(set(s)) == k
        counts[s] += 1
    np.testing.assert_allclose(counts / trials, k / n, atol=0.015)
    assert sorted(P.reservoir_sample(iter([7, 8]), 5, r)) == [7, 8]


def test_bootstrap_ci_width_matches_theory():
    x = rng(6).normal(10.0, 2.0, 400)
    lo, hi = P.bootstrap_ci(x, np.mean, 4000, 0.05, rng(7))
    assert lo < 10.0 < hi or abs(x.mean() - 10.0) > 0.15
    assert lo < x.mean() < hi
    assert hi - lo == pytest.approx(2 * 1.96 * 2.0 / math.sqrt(400), rel=0.2)


def test_entropy_and_mutual_information():
    assert P.entropy([0.5, 0.5]) == pytest.approx(math.log(2))
    assert P.entropy([1.0, 0.0]) == pytest.approx(0.0)
    indep = np.outer([0.3, 0.7], [0.2, 0.5, 0.3])
    assert P.mutual_information(indep) == pytest.approx(0.0, abs=1e-12)
    same = np.diag([0.25, 0.25, 0.5])
    assert P.mutual_information(same) == pytest.approx(P.entropy([0.25, 0.25, 0.5]))
    assert P.mutual_information(same * 7) == pytest.approx(P.mutual_information(same))   # counts are fine


def test_kl_gaussian_closed_form_vs_monte_carlo():
    assert P.kl_gaussian(0, 1, 0, 1) == pytest.approx(0.0)
    a, b = P.kl_gaussian(0, 1, 1, 2), P.kl_gaussian(1, 2, 0, 1)
    assert a != pytest.approx(b)                         # KL is not symmetric
    assert P.kl_monte_carlo(0, 1, 1, 2, 400_000, rng(8)) == pytest.approx(a, abs=0.01)
    assert P.kl_monte_carlo(1, 2, 0, 1, 400_000, rng(9)) == pytest.approx(b, rel=0.02)


def test_gmm_em_recovers_planted_mixture():
    r = rng(10)
    x = np.concatenate([r.normal(-3, 0.5, 600), r.normal(2, 1.0, 1400)])
    w, mu, var, ll = P.gmm_em(x, 2, 60, rng(11))
    o = np.argsort(mu)
    np.testing.assert_allclose(mu[o], [-3, 2], atol=0.1)
    np.testing.assert_allclose(np.sqrt(var[o]), [0.5, 1.0], atol=0.08)
    np.testing.assert_allclose(w[o], [0.3, 0.7], atol=0.03)
    assert w.sum() == pytest.approx(1.0)
    assert all(b >= a - 1e-6 for a, b in zip(ll, ll[1:]))   # EM never decreases the likelihood
