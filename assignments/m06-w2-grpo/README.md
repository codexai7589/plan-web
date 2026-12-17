# M6 W2: GRPO from scratch

The loss pieces of Group Relative Policy Optimization (DeepSeekMath), plus the Dr. GRPO variant:

- `group_advantages`: per-prompt normalization of the G sampled completions' rewards
- `kl_k3`: the per-token k3 KL estimator against the reference model
- `grpo_loss`: clipped surrogate minus beta * KL, with three aggregation modes
  (`grpo` per-sequence mean, `dr_grpo` constant normalization, `token` token-level mean)
- `countdown_reward`: a verifiable reward (format + exact answer) for the Countdown task

Tests use hand-computed numbers. Then build the full sampling loop on Qwen 0.5B + LoRA (assignment page).
Requirements: `torch`, `pytest`.
