# M8 W3: DDPM, the math core

Every equation of "Denoising Diffusion Probabilistic Models" (Ho et al., 2020), as functions you can test:

1. `linear_beta_schedule`, `cosine_beta_schedule`, `alpha_bar`: the schedules from the DDPM paper and
   from Nichol & Dhariwal 2021.
2. `q_sample`: jump straight to x_t. One test runs the noising chain 300 steps and checks that the closed
   form gives the same distribution.
3. `posterior_mean_var`: q(x_{t-1} | x_t, x_0), checked against plain Gaussian conditioning.
4. `predict_x0` and `p_mean_from_eps`: the ε-parameterization (eq. 11).
5. `ddpm_loss` (Algorithm 1) and `sample` (Algorithm 2).

The sampling tests use oracle noise predictors whose answers are known exactly: a one-point dataset must
be hit exactly, and a ±1 dataset must come out about 50/50 with every sample on a data point. Once these pass,
put a small U-Net in place of the oracle and train on MNIST (Kaggle GPU) until the sample grid shows
recognizable digits. Then compare the linear and cosine schedules (break-it) and add a DDIM sampler (stretch).

`pytest -q`. Requirements: `torch`, `pytest`.
