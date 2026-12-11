import numpy as np
import pytest
import torch
import torch.nn.functional as F

import conv as C

rng = np.random.default_rng(0)
CONFIGS = [  # (N, C, H, W, F, k, stride, pad)
    (2, 3, 7, 7, 4, 3, 1, 0),
    (2, 3, 8, 6, 5, 3, 1, 1),
    (1, 2, 9, 9, 3, 3, 2, 1),
    (3, 1, 6, 7, 2, 2, 2, 0),
    (2, 4, 5, 5, 6, 1, 1, 0),
]


def t(a):
    return torch.tensor(a, dtype=torch.float64, requires_grad=True)


def test_im2col_small_example():
    x = np.arange(9, dtype=np.float64).reshape(1, 1, 3, 3)
    cols = C.im2col(x, 2, 2)
    assert cols.shape == (1, 4, 4)
    # first receptive field is the top-left 2x2 window, flattened row-major
    np.testing.assert_array_equal(cols[0, :, 0], [0, 1, 3, 4])
    np.testing.assert_array_equal(cols[0, :, 3], [4, 5, 7, 8])


def test_im2col_padding_and_stride():
    x = rng.standard_normal((2, 3, 5, 5))
    cols = C.im2col(x, 3, 3, stride=2, pad=1)
    assert cols.shape == (2, 27, 9)  # OH = OW = (5 + 2 - 3) // 2 + 1 = 3
    # top-left window: padding row/column is zero
    top_left = cols[0, :, 0].reshape(3, 3, 3)
    assert np.all(top_left[:, 0, :] == 0) and np.all(top_left[:, :, 0] == 0)
    np.testing.assert_allclose(top_left[:, 1:, 1:], x[0, :, :2, :2])


def test_col2im_is_the_adjoint_of_im2col():
    # <im2col(x), y> == <x, col2im(y)> for every x, y: the definition of the backward pass
    x = rng.standard_normal((2, 3, 7, 6))
    y = rng.standard_normal(C.im2col(x, 3, 3, 2, 1).shape)
    lhs = np.sum(C.im2col(x, 3, 3, 2, 1) * y)
    rhs = np.sum(x * C.col2im(y, x.shape, 3, 3, 2, 1))
    assert np.isclose(lhs, rhs)


@pytest.mark.parametrize("cfg", CONFIGS)
def test_conv_forward_matches_torch(cfg):
    N, Cin, H, W, Fo, k, s, p = cfg
    x, w, b = rng.standard_normal((N, Cin, H, W)), rng.standard_normal((Fo, Cin, k, k)), rng.standard_normal(Fo)
    out, _ = C.conv2d_forward(x, w, b, s, p)
    ref = F.conv2d(torch.tensor(x), torch.tensor(w), torch.tensor(b), stride=s, padding=p).numpy()
    assert out.shape == ref.shape
    np.testing.assert_allclose(out, ref, atol=1e-10)


@pytest.mark.parametrize("cfg", CONFIGS)
def test_conv_backward_matches_autograd(cfg):
    N, Cin, H, W, Fo, k, s, p = cfg
    x, w, b = rng.standard_normal((N, Cin, H, W)), rng.standard_normal((Fo, Cin, k, k)), rng.standard_normal(Fo)
    out, cache = C.conv2d_forward(x, w, b, s, p)
    dout = rng.standard_normal(out.shape)
    dx, dw, db = C.conv2d_backward(dout, cache)
    xt, wt, bt = t(x), t(w), t(b)
    F.conv2d(xt, wt, bt, stride=s, padding=p).backward(torch.tensor(dout))
    np.testing.assert_allclose(dx, xt.grad.numpy(), atol=1e-10)
    np.testing.assert_allclose(dw, wt.grad.numpy(), atol=1e-10)
    np.testing.assert_allclose(db, bt.grad.numpy(), atol=1e-10)


@pytest.mark.parametrize("k,s,H,W", [(2, 2, 8, 6), (3, 2, 7, 9), (2, 1, 5, 5)])
def test_maxpool_matches_torch(k, s, H, W):
    x = rng.standard_normal((2, 3, H, W))
    out, cache = C.maxpool_forward(x, k, s)
    xt = t(x)
    ref = F.max_pool2d(xt, k, s)
    np.testing.assert_allclose(out, ref.detach().numpy())
    dout = rng.standard_normal(out.shape)
    ref.backward(torch.tensor(dout))
    np.testing.assert_allclose(C.maxpool_backward(dout, cache), xt.grad.numpy(), atol=1e-12)
