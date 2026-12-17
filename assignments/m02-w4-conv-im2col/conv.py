"""M2 W4: convolution and max-pooling from scratch with im2col (NumPy only).

im2col turns a convolution into one big matrix multiply: every receptive field becomes a column.
Shapes use PyTorch's layout: images (N, C, H, W), weights (F, C, kh, kw).
Output size: OH = (H + 2*pad - kh) // stride + 1 (same for W).
"""
import numpy as np


def out_size(n, k, stride, pad):
    """Output length along one axis: (n + 2*pad - k) // stride + 1."""
    raise NotImplementedError


def im2col(x, kh, kw, stride=1, pad=0):
    """x (N, C, H, W) -> cols (N, C*kh*kw, OH*OW).

    Row order inside a column: channel, then kernel row, then kernel column, so that
    w.reshape(F, -1) @ cols[n] is the convolution of image n. Column order: output pixels
    in row-major order (oh, ow). Zero-pad by `pad` on every side first.
    Loop over the kernel offsets (kh*kw iterations) at most, never over output pixels."""
    raise NotImplementedError


def col2im(cols, x_shape, kh, kw, stride=1, pad=0):
    """The adjoint of im2col: cols (N, C*kh*kw, OH*OW) -> (N, C, H, W).

    Every column entry is ADDED back to the input pixel it came from (receptive fields overlap
    when stride < kernel), and the padding is cropped away. This is exactly the backward pass
    of im2col."""
    raise NotImplementedError


def conv2d_forward(x, w, b, stride=1, pad=0):
    """x (N, C, H, W), w (F, C, kh, kw), b (F,) -> (out (N, F, OH, OW), cache).

    One matmul per batch: out[n] = w.reshape(F, -1) @ im2col(x)[n] + b. Keep in `cache`
    whatever the backward pass needs."""
    raise NotImplementedError


def conv2d_backward(dout, cache):
    """dout (N, F, OH, OW) -> (dx (N, C, H, W), dw (F, C, kh, kw), db (F,)).

    Three matmuls: db sums dout, dw = dout @ cols^T, dcols = w^T @ dout, then dx = col2im(dcols)."""
    raise NotImplementedError


def maxpool_forward(x, k=2, stride=2):
    """x (N, C, H, W) -> (out (N, C, OH, OW), cache). No padding.

    Hint: im2col on x reshaped to (N*C, 1, H, W) gives every window as a column; take the max
    (and remember the argmax for the backward pass)."""
    raise NotImplementedError


def maxpool_backward(dout, cache):
    """dout (N, C, OH, OW) -> dx (N, C, H, W): each window's gradient goes to its max element only."""
    raise NotImplementedError
