# Math kit 4: optimization

The math block of weeks 4 and 10: every optimizer is an update rule, and the condition number decides how
fast gradient descent can go.

1. `gd` and `quadratic_lr_facts`: on f = ½ xᵀHx − bᵀx, GD converges iff lr < 2/λ_max; the best fixed step
   is 2/(λ_min + λ_max). The tests run just above and just below the limit.
2. `momentum_step` (PyTorch's convention) and `adam_step` with bias correction. One test shows that Adam's
   step is ≈ lr whatever the gradient's scale.
3. `ema_weights`: why the EMA is biased toward 0 at the start, and why Adam divides by 1 − βᵗ.
4. `newton` (one step on a quadratic) and Armijo `backtracking`.
5. `steps_to_tol`: a κ = 100 problem needs more than 20× the steps of a κ = 2 problem.

`pytest -q`. Requirements: `numpy`, `pytest`.
