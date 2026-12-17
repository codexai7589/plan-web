# M6 W4: error bars for evals

The statistics every eval table in your portfolio needs, in NumPy:

1. `mean_and_se`, `ci95`: the standard error and the normal 95% interval. The tests check that it
   covers the truth about 95% of the time.
2. `bootstrap_ci`: the percentile bootstrap, for statistics with no formula (median, F1, …).
3. `paired_diff_ci` vs `unpaired_diff_ci`: when two models answer the same questions, use the
   per-question differences. The tests build a case where the paired interval shows a real win and the
   unpaired one calls it a tie.
4. `pass_at_k`: the unbiased estimator from the Codex paper, computed stably. C(1000, 100) has 140 digits.
5. `clustered_se`: questions that share a passage are not independent. Copying each question 5 times
   must not shrink the error bar.
6. `n_for_se`: how many questions you need before you start the eval (2,500 for ±1 point at 50%).

Read Evan Miller's "Adding Error Bars to Evals" (2024) and Section 2.1 of the Codex paper (Chen et al., 2021)
alongside. Then put these functions in your eval harness, so that every number it reports has a CI.

`pytest -q`. Requirements: `numpy`, `pytest`.
