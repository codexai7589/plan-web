import torch
import torch.nn.functional as F

import components as C


def test_rope_relative_property():
    torch.manual_seed(0)
    D = 16
    cos, sin = C.rope_cache(D, 64)
    assert cos.shape == (64, D // 2)
    q, k = torch.randn(1, 1, 1, D), torch.randn(1, 1, 1, D)
    score = lambda m, n: (C.apply_rope(q, cos, sin, offset=m) * C.apply_rope(k, cos, sin, offset=n)).sum()
    assert torch.allclose(score(5, 2), score(20, 17), atol=1e-4)
    assert torch.allclose(score(3, 3), (q * k).sum(), atol=1e-4)
    x = torch.randn(2, 3, 10, D)
    y = C.apply_rope(x, cos, sin)
    assert y.shape == x.shape
    assert torch.allclose(y.norm(dim=-1), x.norm(dim=-1), atol=1e-4), "rotation must preserve norms"
    assert torch.allclose(y[:, :, 0], x[:, :, 0], atol=1e-6), "position 0 is the identity"


def test_rope_pair_layout():
    D = 4
    cos, sin = C.rope_cache(D, 4)
    x = torch.tensor([1.0, 0.0, 1.0, 0.0]).view(1, 1, 1, D)
    y = C.apply_rope(x, cos, sin, offset=1)
    assert torch.allclose(y.flatten(), torch.tensor([torch.cos(torch.tensor(1.0)), torch.sin(torch.tensor(1.0)),
                                                     torch.cos(torch.tensor(0.01)), torch.sin(torch.tensor(0.01))]), atol=1e-5)


def test_rmsnorm():
    m = C.RMSNorm(8)
    with torch.no_grad():
        m.weight.copy_(torch.randn(8))
    x = torch.randn(3, 5, 8)
    assert torch.allclose(m(x), F.rms_norm(x, (8,), m.weight, 1e-6), atol=1e-5)


def test_swiglu():
    torch.manual_seed(0)
    m = C.SwiGLU(8, 20)
    x = torch.randn(2, 3, 8)
    out = m(x)
    assert out.shape == (2, 3, 8)
    x0 = x[0, 0]
    h = F.silu(m.w1.weight @ x0) * (m.w3.weight @ x0)
    assert torch.allclose(out[0, 0], m.w2.weight @ h, atol=1e-5)


def test_repeat_kv_and_memory():
    x = torch.randn(2, 2, 5, 4)
    y = C.repeat_kv(x, 3)
    assert y.shape == (2, 6, 5, 4)
    assert torch.equal(y, x.repeat_interleave(3, dim=1))
    # Llama-2-7B shapes, 4k context, batch 1, fp16: 2 * 32 * 32 * 128 * 4096 * 2 bytes = 2 GiB
    assert C.kv_cache_bytes(32, 32, 128, 4096, 1, 2) == 2 * 1024 ** 3
    assert C.kv_cache_bytes(32, 8, 128, 4096, 1, 2) == 512 * 1024 ** 2


def test_kv_cache():
    c = C.KVCache()
    k1, v1 = torch.randn(1, 2, 3, 4), torch.randn(1, 2, 3, 4)
    k2, v2 = torch.randn(1, 2, 1, 4), torch.randn(1, 2, 1, 4)
    c.update(k1, v1)
    K, V = c.update(k2, v2)
    assert K.shape == (1, 2, 4, 4) and torch.equal(K[:, :, 3:], k2) and torch.equal(V[:, :, :3], v1)


def test_filters_and_sampling():
    logits = torch.log(torch.tensor([[0.5, 0.3, 0.15, 0.05]]))
    tk = C.top_k_filter(logits, 2)
    assert torch.isinf(tk[0, 2:]).all() and torch.isfinite(tk[0, :2]).all()
    tp = C.top_p_filter(logits, 0.7)
    assert torch.isfinite(tp[0, :2]).all() and torch.isinf(tp[0, 2:]).all()
    tp0 = C.top_p_filter(logits, 0.0)
    assert torch.isfinite(tp0).sum() == 1 and torch.isfinite(tp0[0, 0])
    g = torch.Generator().manual_seed(0)
    draws = torch.stack([C.sample(logits, top_p=0.7, generator=g) for _ in range(300)]).flatten()
    assert set(draws.tolist()) <= {0, 1} and len(set(draws.tolist())) == 2
    assert C.sample(torch.tensor([[0.1, 3.0, 0.2]]), temperature=0).item() == 1
    shuffled = torch.tensor([[0.1, 0.0, 5.0, 2.0]])
    assert torch.isfinite(C.top_p_filter(shuffled, 0.5)).tolist() == [[False, False, True, False]]
