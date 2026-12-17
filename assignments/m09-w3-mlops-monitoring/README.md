# M9 W3 applied track: monitoring and safe rollout

A model in production fails quietly: the inputs drift, the confidence goes wrong, a release is worse than it
looks. Build the statistics a monitoring stack runs, in NumPy:

1. **Drift**: `psi` (with the usual 0.1 / 0.25 rule of thumb), `ks_statistic` + `ks_pvalue`,
   `chi2_stat` for categorical features, and `page_hinkley` for a shift in the mean of a stream
   (error rate, latency, an LLM judge's score).
2. **Calibration**: `ece`, and `fit_temperature` by golden-section search. The tests take an
   overconfident model, recover T ≈ 3, and confirm that no prediction changes.
3. **Experiments**: `sample_size_per_arm` (3,841 users per arm to detect 10% → 12%) and
   `two_proportion_z`.
4. **Rollout**: `canary_decision` (wait, promote or roll back). It blocks only an increase that is both
   significant and large enough to matter.

Then build the system around it. Log the inputs, outputs and latency of your M7 W4 service. Run a nightly
drift job that compares the PSI of 5 features against a reference window. Track a golden-set eval in CI
that fails the build when quality drops by more than 2 points, with the M6 W4 confidence intervals.
Write a one-page incident playbook for "quality dropped after a model update": what to check first
(data, prompt, model, retrieval, tokenizer), how to roll back, and what the postmortem records.

Read alongside: Guo et al. 2017 (calibration), Sculley et al. 2015 ("Hidden Technical Debt in ML
Systems"), Google's "Rules of Machine Learning", and Kohavi, Tang & Xu, *Trustworthy Online
Controlled Experiments* (ch. 17–19).

`pytest -q`. Requirements: `numpy`, `pytest`.
