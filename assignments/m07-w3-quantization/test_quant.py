import torch

import quant as Q

torch.manual_seed(0)


def test_absmax():
    x = torch.randn(64, 32)
    q, s = Q.absmax_quantize(x)
    assert q.dtype == torch.int8 and q.abs().max() == 127
    assert torch.isclose(torch.as_tensor(s), x.abs().max() / 127)
    err = (Q.dequantize(q, s) - x).abs().max()
    assert err <= s / 2 + 1e-6


def test_zeropoint_beats_absmax_on_positive_data():
    x = torch.rand(1000) * 5 + 3  # all positive: absmax wastes half the range
    q, s, zp = Q.zeropoint_quantize(x)
    assert q.dtype == torch.int8 and q.min() >= -128 and q.max() <= 127
    e_zp = (Q.dequantize(q, s, zp) - x).abs().mean()
    qa, sa = Q.absmax_quantize(x)
    e_abs = (Q.dequantize(qa, sa) - x).abs().mean()
    assert e_zp < e_abs
    assert (Q.dequantize(q, s, zp) - x).abs().max() <= s * 0.51


def test_per_channel_handles_outlier_row():
    W = torch.randn(16, 64) * 0.02
    W[3] *= 100  # one outlier channel
    qt, st = Q.absmax_quantize(W)
    qc, sc = Q.absmax_per_channel(W)
    assert sc.shape == (16, 1) and qc.dtype == torch.int8
    e_t = (Q.dequantize(qt, st) - W)[torch.arange(16) != 3].abs().mean()
    e_c = (Q.dequantize(qc, sc) - W)[torch.arange(16) != 3].abs().mean()
    assert e_c < e_t / 10


def test_int4_groups():
    W = torch.randn(8, 256)
    q, s = Q.int4_group_quantize(W, 64)
    assert q.dtype == torch.int8 and q.min() >= -8 and q.max() <= 7 and s.shape == (8, 4)
    Wd = Q.int4_group_dequantize(q, s, 64)
    assert Wd.shape == W.shape
    per_group_bound = s.repeat_interleave(64, dim=1) / 2 + 1e-6
    assert ((Wd - W).abs() <= per_group_bound).all()
    assert torch.allclose(s[2, 1], W[2, 64:128].abs().max() / 7)
