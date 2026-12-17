# Phase 2 kit: Bayesian ML (weeks 56–59)

| Module | Week | What you implement |
|---|---|---|
| `blr.py` | 56 | Beta–Bernoulli updates and Thompson sampling on a bandit, the Gaussian-mean posterior, Bayesian linear regression (posterior, predictive variance that grows away from the data) and its evidence. The evidence picks the right polynomial degree by itself: Occam's razor |
| `gp.py` | 57 | the RBF kernel, GP regression with a Cholesky solve, the log marginal likelihood, prior samples, and choosing the lengthscale by maximizing the marginal likelihood |
| `mcmc.py` | 58 | random-walk Metropolis, leapfrog (reversible, nearly energy-conserving) and HMC, Gibbs for a bivariate normal, autocorrelation and effective sample size. On a banana-shaped posterior HMC gives > 3× the effective samples of Metropolis |
| `vi.py` | 59 | CAVI for a Gaussian (mean field is overconfident) and for the Bayesian Gaussian mixture of Blei et al. (the ELBO never decreases), a Monte Carlo ELBO, reparameterized VI (ADVI) and Bayesian logistic regression with it |

`pytest test_gp.py -q` for one module, `pytest -q` for all. Requirements: `numpy`, `pytest`.
