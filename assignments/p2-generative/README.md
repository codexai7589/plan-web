# Phase 2 kit: generative models (weeks 47–55)

Four modules, one per assignment. The math is in NumPy so the tests can check it exactly; each assignment
then asks you to build the real model in PyTorch with these functions as the core.

| Module | Week | What you implement |
|---|---|---|
| `vae.py` | 47–48 | reparameterization, Gaussian log-density, KL (closed form, checked by Monte Carlo), a stable Bernoulli log-likelihood, the ELBO and β-VAE, log-mean-exp and the IWAE bound. One test uses a linear-Gaussian model where log p(x) is known: the exact posterior closes the gap, and IWAE with many samples gets there from a poor q |
| `flows.py` | 51 | RealNVP affine coupling (forward, inverse, log-det), sampling and the exact log-likelihood through a stack of layers, and a planar flow. Log-dets are checked against a numerical Jacobian, and one test integrates the density over a grid: it sums to 1 |
| `gan.py` | 53 | stable losses from logits, minimax vs non-saturating generator losses (their gradients at the start of training), the optimal discriminator and Theorem 1 (V = 2 JS − log 4), and the WGAN-GP critic pieces |
| `score.py` | 54–55 | Gaussian and mixture scores, denoising score matching, Langevin and annealed Langevin samplers (plain Langevin gets each mode right but not the mode weights; annealing fixes it), the VP-SDE marginal (checked by simulating the SDE with Euler–Maruyama), conditional flow matching and an Euler sampler |

Run one module's tests with `pytest test_vae.py -q`, or all of them with `pytest -q`. Requirements: `numpy`, `pytest`.
