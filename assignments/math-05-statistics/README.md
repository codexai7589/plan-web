# Math kit 5: statistics

The math block of weeks 5, 35 and 45: what an ML engineer needs to say "this improvement is real".

1. `norm_cdf` / `norm_ppf`, and `mean_ci` (the test checks 95% coverage over 3,000 simulated experiments).
2. `bootstrap_ci`: a CI for any statistic, mean or median.
3. `permutation_test` and `welch_t`: is the difference between two runs more than noise?
4. `sample_size_two_means`: 63 per group for a medium effect, and a simulation that confirms the power.
5. `bonferroni` and `benjamini_hochberg`: you will compare many checkpoints; correct for it.
6. `kfold_indices` and `poly_bias_variance`: the bias–variance tradeoff, measured instead of drawn.

`pytest -q`. Requirements: `numpy`, `pytest`.
