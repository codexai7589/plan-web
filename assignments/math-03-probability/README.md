# Math kit 3: probability

The math block of weeks 3 and 15 (and the depth pass in week 77).

1. **Bayes' rule**: `posterior` and the medical-test classic, checked against a simulation of 400k people.
2. **Sampling by the inverse CDF**: exponential and categorical samplers from uniform numbers. The
   categorical one is exactly what `torch.multinomial` does when you sample tokens.
3. **Maximum likelihood → losses**: `mle_gaussian`, `mle_categorical`, `gaussian_nll` (MSE is a Gaussian
   NLL with fixed variance) and `bernoulli_nll` (binary cross-entropy).
4. **Expectation and the CLT**: a Monte Carlo estimate with a 95% interval, the sample covariance, and
   a CLT experiment: means of 50 exponential draws are already close to normal.
5. **Depth (week 77)**: conditioning a multivariate normal (the formula behind GPs and Kalman filters)
   and the stationary distribution of a Markov chain (run `pytest -k depth`).

`pytest -q`. Requirements: `numpy`, `pytest`.
