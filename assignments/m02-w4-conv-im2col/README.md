# M2 W4: conv2d and max-pool from scratch (im2col)

Build the two layers a CNN is made of, in NumPy, forward and backward:

1. `im2col`: every receptive field becomes one column, so a convolution is a single matmul.
2. `col2im`: the adjoint of `im2col` (overlapping windows add up). It is the backward pass of `im2col`.
3. `conv2d_forward` / `conv2d_backward`: three matmuls give `dx`, `dw`, `db`.
4. `maxpool_forward` / `maxpool_backward`: the gradient flows only to each window's max.

The tests compare everything with `torch.nn.functional.conv2d` / `max_pool2d` and autograd, in float64.
Then build ResNet-20 in PyTorch for the project (target: ≥ 91% on CIFAR-10, the paper reports 91.25%).

Before coding, write the shapes on paper for x (2, 3, 8, 8), w (4, 3, 3, 3), stride 1, pad 1.

`pytest -q`. Requirements: `numpy`, `torch` (tests only), `pytest`.
