# Math kit 2: calculus and matrix calculus

The math block of weeks 2 and 6. Backprop is the chain rule; here you check every derivative you write.

1. **Numerical derivatives**: `num_grad` (any shape), `num_jacobian` and `rel_error`. These are the
   gradient checker you will reuse in every kit until the end of the plan.
2. **Scalar calculus**: a stable `sigmoid` and its derivative, a second-order Taylor model, and a
   Hessian-vector product from two gradient calls (`hvp_fd`).
3. **Backward passes for whole matrices**: `linear_backward` (derive Y = XW ⇒ dX = dY·Wᵀ, dW = Xᵀ·dY from the
   differential dY = dX·W + X·dW), `relu_backward`, `softmax_ce` + `softmax_ce_backward` (= (softmax − onehot)/B),
   `mse_grad`, and `layernorm_backward` (the hardest one; derive it on paper first).

Each test compares your analytic gradient with `num_grad`, which is exactly the check you'll run on your
tensor autograd in week 6. `pytest -q`. Requirements: `numpy`, `pytest`.
