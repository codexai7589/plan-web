# M2 W3: optimizers matched to torch.optim

Write the update rules on paper (with Adam's bias correction), then implement each class in
`optim.py` as a `torch.optim.Optimizer` subclass. Tests run your optimizer and PyTorch's side by
side on the same model and data for 50 steps and require the weights to match to 1e-6.

Semantics to match (read the PyTorch docs pages for each optimizer's algorithm box):
- SGD: momentum buffer `buf = momentum * buf + grad` (first step: `buf = grad`), Nesterov
  `grad = grad + momentum * buf`, L2 `weight_decay` added to the grad before momentum.
- RMSprop: `sq = alpha * sq + (1 - alpha) * g^2`, `p -= lr * g / (sqrt(sq) + eps)`.
- Adam: L2 weight decay added to the grad; AdamW: decoupled `p *= 1 - lr * wd` before the Adam step.

Requirements: `torch`, `pytest`.
