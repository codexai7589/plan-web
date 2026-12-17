import math

import pytest
import torch
import torch.nn.functional as F

import longctx as L


def qkv(B=2, H=4, T=12, D=16, seed=0):
    g = torch.Generator().manual_seed(seed)
    return [torch.randn(B, H, T, D, generator=g) for _ in range(3)]


# ------------------------------------------------------------------ biases and masks
def test_alibi_slopes_and_bias():
    torch.testing.assert_close(L.alibi_slopes(8), torch.tensor([2.0 ** -k for k in range(1, 9)]))
    b = L.alibi_bias(4, 5)
    s = L.alibi_slopes(4)
    assert b.shape == (4, 5, 5)
    assert b[2, 4, 1].item() == pytest.approx(-s[2].item() * 3)
    assert b[0, 3, 3].item() == 0.0 and torch.isinf(b[1, 1, 2]) and b[1, 1, 2] < 0


def test_masked_attention_matches_sdpa():
    q, k, v = qkv()
    causal = torch.ones(12, 12, dtype=torch.bool).tril()
    torch.testing.assert_close(L.masked_attention(q, k, v, mask=causal), F.scaled_dot_product_attention(q, k, v, is_causal=True))
    bias = L.alibi_bias(4, 12)
    torch.testing.assert_close(L.masked_attention(q, k, v, bias=bias), F.scaled_dot_product_attention(q, k, v, attn_mask=bias))


def test_sliding_window_and_sinks():
    m = L.sliding_window_mask(6, 3)
    assert m[5].tolist() == [False, False, False, True, True, True]
    assert m[1].tolist() == [True, True, False, False, False, False]
    assert torch.equal(L.sliding_window_mask(6, 100), torch.ones(6, 6, dtype=torch.bool).tril())
    s = L.sink_mask(8, 3, 2)
    assert s[7].nonzero().flatten().tolist() == [0, 1, 5, 6, 7]
    assert s[0].nonzero().flatten().tolist() == [0]                      # still causal


def test_window_really_limits_what_a_query_sees():
    q, k, v = qkv(T=10)
    mask = L.sliding_window_mask(10, 4)
    out = L.masked_attention(q, k, v, mask=mask)
    k2, v2 = k.clone(), v.clone()
    k2[:, :, 2], v2[:, :, 2] = 100.0, -100.0                             # token 2 is outside query 9's window
    out2 = L.masked_attention(q, k2, v2, mask=mask)
    torch.testing.assert_close(out[:, :, 9], out2[:, :, 9])
    assert not torch.allclose(out[:, :, 4], out2[:, :, 4])               # query 4 does see token 2


# ------------------------------------------------------------------ RoPE scaling
def test_position_interpolation():
    f = L.rope_inv_freq(64)
    assert f.shape == (32,) and f[0].item() == 1.0
    torch.testing.assert_close(f[1], torch.tensor(10000.0 ** (-2 / 64), dtype=torch.float64))
    a = L.rope_angles(L.interpolate_positions([8 * 4096], 8.0), f)
    torch.testing.assert_close(a, L.rope_angles([4096], f))           # 32K positions look like 4K


def test_ntk_base_keeps_fast_dims_and_stretches_slow_ones():
    dim, s = 64, 8.0
    f, g = L.rope_inv_freq(dim), L.rope_inv_freq(dim, L.ntk_base(10000.0, s, dim))
    assert g[0].item() == 1.0                                          # highest frequency unchanged
    assert g[-1].item() == pytest.approx(f[-1].item() / s, rel=1e-9)   # lowest divided by the scale
    assert (g <= f + 1e-15).all()


def test_yarn_by_parts():
    dim, base, s, ctx = 64, 10000.0, 8.0, 4096
    f, y = L.rope_inv_freq(dim, base), L.yarn_inv_freq(dim, base, s, ctx)
    r = ctx * f / (2 * math.pi)
    torch.testing.assert_close(y[r > 32], f[r > 32])                   # fast dims: untouched
    torch.testing.assert_close(y[r < 1], f[r < 1] / s)                 # slow dims: interpolated
    mid = (r >= 1) & (r <= 32)
    assert mid.any() and ((y[mid] < f[mid]) & (y[mid] > f[mid] / s)).all()
    assert L.yarn_mscale(1.0) == 1.0 and L.yarn_mscale(8.0) == pytest.approx(0.1 * math.log(8) + 1)


# ------------------------------------------------------------------ latent attention
def test_latent_attention_absorbed_equals_naive():
    torch.manual_seed(0)
    m = L.LatentAttention(d_model=64, n_heads=8, d_head=32, d_c=64)
    x = torch.randn(2, 10, 64)
    torch.testing.assert_close(m.forward_absorbed(x), m(x), atol=1e-5, rtol=1e-4)


def test_latent_attention_is_causal_and_cache_is_small():
    torch.manual_seed(1)
    m = L.LatentAttention(d_model=64, n_heads=8, d_head=32, d_c=64)
    x = torch.randn(1, 10, 64)
    y = m(x)
    x2 = x.clone()
    x2[:, 7:] = torch.randn(1, 3, 64)
    torch.testing.assert_close(m(x2)[:, :7], y[:, :7])                 # the future cannot leak back
    assert m.cache_floats_per_token() == 64
    assert 2 * 8 * 32 / m.cache_floats_per_token() == 8                # 8x smaller than a full KV cache
    assert sum(p.numel() for p in m.parameters()) == 64 * 256 + 64 * 64 + 2 * 64 * 256 + 256 * 64
