"""Phase 2, week 59: variational inference. Coordinate-ascent VI (CAVI) for a Gaussian and for the
Bayesian mixture of Gaussians in Blei, Kucukelbir & McAuliffe (2016, section 3), then reparameterized
("black-box") VI with a diagonal Gaussian q, applied to Bayesian logistic regression.
"""
import math

import numpy as np


def kl_gaussian_1d(m1, v1, m2, v2):
    """KL( N(m1, v1) || N(m2, v2) ) = ½ (log(v2/v1) + (v1 + (m1 - m2)²)/v2 - 1)."""
    raise NotImplementedError


def cavi_gaussian(mu, Lam, iters):
    """Mean-field q(z) = prod_i N(m_i, v_i) for a target N(mu, Lam⁻¹) (Lam = precision). Start at m = 0;
    each iteration updates i = 0..d-1 in order: m_i = mu_i - (1/Lam_ii) sum_{j≠i} Lam_ij (m_j - mu_j).
    v_i = 1/Lam_ii (fixed). Returns (m, v). Note v_i <= the true marginal variance: mean field is overconfident."""
    raise NotImplementedError


def cavi_gmm(x, K, sigma2, iters, rng):
    """CAVI for mu_k ~ N(0, sigma2), c_i ~ Uniform(K), x_i | c_i, mu ~ N(mu_{c_i}, 1) (1-D data x).
    q(mu_k) = N(m_k, s2_k), q(c_i) = Cat(phi_i). Init: m = rng.choice(x, K, replace=False), s2 = ones(K).
    Each iteration: phi_ik ∝ exp(m_k x_i - ½ (s2_k + m_k²)) (normalize stably per row), then
    s2_k = 1 / (1/sigma2 + sum_i phi_ik) and m_k = s2_k * sum_i phi_ik x_i.
    After each iteration compute the ELBO:
      sum_k [-½ log(2π sigma2) - (s2_k + m_k²)/(2 sigma2) + ½ log(2πe s2_k)]
      + sum_i [-log K + sum_k phi_ik (-½ log 2π - ½ (x_i² - 2 x_i m_k + s2_k + m_k²)) - sum_k phi_ik log phi_ik]
    (0 log 0 = 0). Returns (m, s2, phi, elbos) with elbos a list of length iters."""
    raise NotImplementedError


def elbo_diag(logp, m, log_s, eps):
    """Monte Carlo ELBO for q = N(m, diag(exp(log_s)²)) with eps of shape (S, d):
    z = m + exp(log_s) * eps; mean over rows of logp(z) (logp maps (S, d) -> (S,)) plus the entropy
    sum(log_s) + d/2 log(2πe)."""
    raise NotImplementedError


def advi(grad_logp, d, steps, lr, n_samples, rng, m0=None):
    """Reparameterized VI by gradient ascent on the ELBO. Start m = m0 (or zeros), log_s = zeros. Each step:
    eps = rng.normal(size=(n_samples, d)); s = exp(log_s); z = m + s eps; g = grad_logp(z) (shape (S, d));
    m += lr * mean(g, axis 0); log_s += lr * (mean(g * eps, axis 0) * s + 1). Returns (m, log_s)."""
    raise NotImplementedError


def logreg_grad_logp(X, y, prior_var):
    """Gradient of the log joint of Bayesian logistic regression, w ~ N(0, prior_var I), y_i in {0, 1},
    p(y_i = 1) = σ(x_i·w). Returns a function W (S, d) -> (S, d): row s = Xᵀ(y - σ(X w_s)) - w_s / prior_var."""
    raise NotImplementedError
