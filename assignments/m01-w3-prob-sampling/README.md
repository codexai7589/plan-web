# M1 W3 applied track: probability, sampling and EM

This week you derive every loss from a likelihood. This kit covers the rest of the probability that
quiz-style interview rounds (Google DeepMind especially) ask, with NumPy only:

1. **Estimation:** Gaussian MLE (why it divides by n), the Normal-Normal posterior (precisions add;
   MAP is a shrunk average) and Beta-Binomial updating (mean vs MAP vs MLE).
2. **Sampling:** inverse-transform, rejection sampling (acceptance rate = 1/M), importance sampling
   for a rare event where plain Monte Carlo returns 0, the self-normalized version for unnormalized
   targets, Kish's effective sample size, and **reservoir sampling** (a classic coding question:
   uniform k of a stream of unknown length).
3. **Uncertainty:** the percentile bootstrap, checked against the 1.96 σ/√n formula.
4. **Information theory:** entropy, mutual information, KL between Gaussians in closed form and by
   Monte Carlo (and why KL is not symmetric).
5. **EM for a Gaussian mixture**, in log space, with a test that the likelihood never decreases.

Then answer out loud, without notes: why does L2 regularization equal a Gaussian prior? What is the
expected number of coin flips to see two heads in a row (6)? When does importance sampling blow up?

Watch: Stanford CS229 Lecture 13 (Andrew Ng on EM, the deep one), StatQuest (maximum likelihood,
bootstrapping), ritvikmath (EM, rejection sampling, KL), and Harvard Stat 110 lectures 1, 4 and 9 for the
classic probability puzzles.

`pytest -q`. Requirements: `numpy`, `pytest`.
