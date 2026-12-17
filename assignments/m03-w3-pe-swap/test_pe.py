import math

import pytest
import torch
import torch.nn.functional as F

import pe as P


# ------------------------------------------------------------------ 1. absolute
def test_sinusoidal_values():
    pe = P.sinusoidal_table(5, 8)
    assert pe.shape == (5, 8)
    assert torch.allclose(pe[0], torch.tensor([0.0, 1.0] * 4)), "position 0: sin 0 = 0, cos 0 = 1"
    w1 = 10000.0 ** (-2 / 8)
    assert torch.allclose(pe[3, 0:4], torch.tensor([math.sin(3), math.cos(3), math.sin(3 * w1), math.cos(3 * w1)]), atol=1e-6)
    assert torch.allclose(P.sinusoidal_table(4, 8, offset=2), P.sinusoidal_table(6, 8)[2:], atol=1e-6)


def test_sinusoidal_dot_product_depends_only_on_distance():
    pe = P.sinusoidal_table(200, 32)
    d = lambda a, b: (pe[a] * pe[b]).sum()
    assert torch.allclose(d(10, 17), d(150, 157), atol=1e-4)
    assert torch.allclose(d(0, 0), torch.tensor(16.0), atol=1e-4), "each (sin, cos) pair has norm 1"


def test_learned_pe():
    m = P.LearnedPE(16, 8)
    assert m(10).shape == (10, 8)
    assert torch.equal(m(4, offset=3), m.emb.weight[3:7])
    with pytest.raises(ValueError):
        m(17)


# ------------------------------------------------------------------ 2. RoPE
def test_rope_cache():
    cos, sin = P.rope_cache(8, 10)
    assert cos.shape == sin.shape == (10, 4)
    assert torch.allclose(cos[0], torch.ones(4)) and torch.allclose(sin[0], torch.zeros(4))
    assert torch.allclose(sin[2, 1], torch.tensor(math.sin(2 * 10000.0 ** (-2 / 8))), atol=1e-6)


def test_rope_pair_layout():
    cos, sin = P.rope_cache(4, 4)
    x = torch.tensor([1.0, 0.0, 1.0, 0.0]).view(1, 1, 1, 4)
    y = P.apply_rope(x, cos, sin, offset=1)
    want = torch.tensor([math.cos(1.0), math.sin(1.0), math.cos(0.01), math.sin(0.01)])
    assert torch.allclose(y.flatten(), want, atol=1e-5)


def test_rope_is_complex_multiplication():
    torch.manual_seed(0)
    D, T = 8, 6
    cos, sin = P.rope_cache(D, T)
    x = torch.randn(2, 3, T, D)
    z = torch.view_as_complex(x.view(2, 3, T, D // 2, 2).contiguous())
    rot = torch.polar(torch.ones_like(cos), torch.atan2(sin, cos))
    want = torch.view_as_real(z * rot).flatten(-2)
    assert torch.allclose(P.apply_rope(x, cos, sin), want, atol=1e-5)


def test_rope_relative_property_and_norms():
    torch.manual_seed(0)
    D = 16
    cos, sin = P.rope_cache(D, 64)
    q, k = torch.randn(1, 1, 1, D), torch.randn(1, 1, 1, D)
    score = lambda m, n: (P.apply_rope(q, cos, sin, offset=m) * P.apply_rope(k, cos, sin, offset=n)).sum()
    assert torch.allclose(score(5, 2), score(40, 37), atol=1e-4), "q·k must depend only on m - n"
    assert torch.allclose(score(9, 9), (q * k).sum(), atol=1e-4)
    x = torch.randn(2, 3, 10, D)
    y = P.apply_rope(x, cos, sin)
    assert torch.allclose(y.norm(dim=-1), x.norm(dim=-1), atol=1e-4), "a rotation keeps the norm"
    assert torch.allclose(y[:, :, 0], x[:, :, 0]), "position 0 is not rotated"


def test_position_interpolation():
    c1, s1 = P.rope_cache(8, 20)
    c2, s2 = P.rope_cache(8, 40, scale=2.0)
    assert torch.allclose(c2[0::2], c1, atol=1e-6) and torch.allclose(s2[0::2], s1, atol=1e-6), \
        "with scale 2, position 2p gets the angle position p had"


def test_ntk_base():
    D, s = 64, 4.0
    b = P.ntk_base(10000.0, D, s)
    assert math.isclose(b, 10000.0 * s ** (D / (D - 2)), rel_tol=1e-9)
    slow = lambda base: base ** (-(D - 2) / D)
    assert math.isclose(slow(b), slow(10000.0) / s, rel_tol=1e-9), "the slowest pair turns s times slower"
    c, _ = P.rope_cache(D, 3, base=b)
    c0, _ = P.rope_cache(D, 3)
    assert torch.allclose(c[:, 0], c0[:, 0]), "the fastest pair is unchanged"


# ------------------------------------------------------------------ 3. ALiBi
def test_alibi_slopes():
    torch.testing.assert_close(P.alibi_slopes(8), torch.tensor([2.0 ** -k for k in range(1, 9)]))
    torch.testing.assert_close(P.alibi_slopes(4), torch.tensor([2.0 ** -2, 2.0 ** -4, 2.0 ** -6, 2.0 ** -8]))
    # 6 heads: the 4-head slopes, then the 1st and 3rd of the 8-head slopes
    torch.testing.assert_close(P.alibi_slopes(6), torch.tensor([2.0 ** -2, 2.0 ** -4, 2.0 ** -6, 2.0 ** -8, 2.0 ** -1, 2.0 ** -3]))


def test_alibi_bias():
    b = P.alibi_bias(4, 5)
    s = P.alibi_slopes(4)
    assert b.shape == (4, 5, 5)
    assert torch.all(torch.diagonal(b, dim1=1, dim2=2) == 0)
    assert torch.isclose(b[1, 4, 1], -s[1] * 3)
    assert torch.isinf(b[0, 1, 2]) and b[0, 1, 2] < 0, "future keys are masked"


# ------------------------------------------------------------------ 4. attention and the model
def _manual_attention(m, x, rope=None, alibi=None):
    B, T, C = x.shape
    q, k, v = m.qkv(x).view(B, T, 3, m.n_head, m.hd).permute(2, 0, 3, 1, 4)
    if rope is not None:
        q, k = P.apply_rope(q, *rope), P.apply_rope(k, *rope)
    att = q @ k.transpose(-1, -2) / math.sqrt(m.hd)
    if alibi is not None:
        att = att + alibi
    else:
        att = att.masked_fill(torch.ones(T, T).triu(1).bool(), float("-inf"))
    y = F.softmax(att, -1) @ v
    return m.proj(y.transpose(1, 2).reshape(B, T, C))


@pytest.mark.parametrize("pos", ["none", "rope", "alibi"])
def test_attention_matches_manual(pos):
    torch.manual_seed(0)
    m = P.Attention(32, 4, pos)
    x = torch.randn(2, 9, 32)
    rope = P.rope_cache(8, 9) if pos == "rope" else None
    alibi = P.alibi_bias(4, 9) if pos == "alibi" else None
    assert torch.allclose(m(x, rope, alibi), _manual_attention(m, x, rope, alibi), atol=1e-5)


def test_alibi_bias_depends_only_on_distance():
    b = P.alibi_bias(4, 12)
    assert torch.equal(b[:, 5, 2], b[:, 10, 7]), "the same distance gets the same penalty anywhere"
    assert torch.all(b[:, 9, 0] < b[:, 9, 8]), "farther keys get a larger penalty"


@pytest.mark.parametrize("pos", P.POS)
def test_model_shapes_and_causality(pos):
    torch.manual_seed(0)
    m = P.TinyGPT(50, dim=32, n_head=4, n_layer=2, max_T=16, pos=pos).eval()
    idx = torch.randint(0, 50, (2, 12))
    out = m(idx)
    assert out.shape == (2, 12, 50)
    idx2 = idx.clone()
    idx2[:, 8:] = (idx2[:, 8:] + 1) % 50
    assert torch.allclose(m(idx2)[:, :8], out[:, :8], atol=1e-5), "changing future tokens changed the past"


@pytest.mark.parametrize("pos", ["none", "sinusoidal", "rope", "alibi"])
def test_runs_past_training_length(pos):
    m = P.TinyGPT(50, dim=32, n_head=4, n_layer=1, max_T=16, pos=pos)
    assert m(torch.randint(0, 50, (1, 40))).shape == (1, 40, 50)


def test_learned_cannot_extrapolate_and_none_has_no_position_params():
    m = P.TinyGPT(50, dim=32, n_head=4, n_layer=1, max_T=16, pos="learned")
    with pytest.raises(ValueError):
        m(torch.randint(0, 50, (1, 17)))
    n_none = sum(p.numel() for p in P.TinyGPT(50, dim=32, n_head=4, n_layer=1, max_T=16, pos="none").parameters())
    for pos in ["sinusoidal", "rope", "alibi"]:
        n = sum(p.numel() for p in P.TinyGPT(50, dim=32, n_head=4, n_layer=1, max_T=16, pos=pos).parameters())
        assert n == n_none, f"{pos} adds no trainable parameters"
    n_learned = sum(p.numel() for p in m.parameters())
    assert n_learned == n_none + 16 * 32


def test_where_the_position_signal_lives():
    """Feed the same token 10 times. Learned and sinusoidal tables change the input itself, so the outputs differ
    by position. RoPE and ALiBi only change how much each token attends to the others; when every value vector is
    the same, every mix is the same, so the outputs are identical, exactly as with no positions at all."""
    torch.manual_seed(0)
    idx = torch.full((1, 10), 7)
    for pos in P.POS:
        m = P.TinyGPT(20, dim=32, n_head=4, n_layer=2, max_T=16, pos=pos).eval()
        out = m(idx)[0]
        spread = (out - out[0]).abs().max().item()
        if pos in ("learned", "sinusoidal"):
            assert spread > 1e-3, f"{pos}: outputs should depend on position"
        else:
            assert spread < 1e-4, f"{pos}: identical tokens should give identical outputs"
