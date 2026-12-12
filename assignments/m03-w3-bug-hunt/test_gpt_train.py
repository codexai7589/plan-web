import math

import pytest
import torch
import torch.nn as nn
import torch.nn.functional as F

import gpt_train as G

torch.manual_seed(0)


def test_causal_mask_blocks_the_future():
    m = G.causal_mask(4)
    assert m.dtype == torch.bool and m.shape == (4, 4)
    assert m[3, 0] and m[2, 2] and not m[0, 1]
    assert m.sum() == 10


def test_attention_matches_sdpa():
    q, k, v = (torch.randn(2, 3, 5, 8) for _ in range(3))
    ref = F.scaled_dot_product_attention(q, k, v, is_causal=True)
    out = G.attention(q, k, v, G.causal_mask(5))
    torch.testing.assert_close(out, ref, atol=1e-5, rtol=1e-5)
    torch.testing.assert_close(G.attention(q, k, v), F.scaled_dot_product_attention(q, k, v), atol=1e-5, rtol=1e-5)


def test_attention_rows_are_convex_combinations():
    q, k = torch.randn(1, 1, 4, 8), torch.randn(1, 1, 4, 8)
    v = torch.eye(4).view(1, 1, 4, 4)           # output row = attention weights
    w = G.attention(q, k, v, G.causal_mask(4))[0, 0]
    torch.testing.assert_close(w.sum(-1), torch.ones(4))
    assert torch.all(w.triu(1) == 0)


def test_layer_norm_matches_torch():
    x = torch.randn(4, 7, 16)
    w, b = torch.randn(16), torch.randn(16)
    torch.testing.assert_close(G.layer_norm(x, w, b), F.layer_norm(x, (16,), w, b), atol=1e-5, rtol=1e-5)


def test_shift_targets():
    t = torch.arange(10).view(2, 5)
    x, y = G.shift_targets(t)
    assert x.tolist() == [[0, 1, 2, 3], [5, 6, 7, 8]]
    assert y.tolist() == [[1, 2, 3, 4], [6, 7, 8, 9]]


def test_lm_loss_ignores_padding():
    logits = torch.randn(2, 3, 5)
    y = torch.tensor([[1, 2, 0], [3, 0, 0]])       # 0 = pad
    keep = y != 0
    ref = F.cross_entropy(logits[keep], y[keep])
    assert G.lm_loss(logits, y, pad_id=0).item() == pytest.approx(ref.item(), rel=1e-5)
    assert G.lm_loss(logits, y).item() == pytest.approx(F.cross_entropy(logits.view(6, 5), y.view(6)).item(), rel=1e-5)


def test_lr_schedule():
    kw = dict(warmup=10, max_steps=110, max_lr=1.0, min_lr=0.1)
    assert G.lr_at(0, **kw) == pytest.approx(0.1)
    assert G.lr_at(9, **kw) == pytest.approx(1.0)
    assert G.lr_at(10, **kw) == pytest.approx(1.0)               # cosine starts at the peak
    assert G.lr_at(60, **kw) == pytest.approx(0.55)              # halfway: (max + min) / 2
    assert G.lr_at(110, **kw) == pytest.approx(0.1)
    assert G.lr_at(500, **kw) == pytest.approx(0.1)


def test_param_groups_skip_biases_and_norms():
    m = nn.Sequential(nn.Linear(4, 8), nn.LayerNorm(8), nn.Linear(8, 2))
    decay, rest = G.param_groups(m, 0.1)
    assert decay["weight_decay"] == 0.1 and rest["weight_decay"] == 0.0
    assert all(p.dim() == 2 for p in decay["params"]) and len(decay["params"]) == 2
    assert all(p.dim() == 1 for p in rest["params"]) and len(rest["params"]) == 4


def test_train_step_uses_fresh_gradients():
    torch.manual_seed(1)
    m = nn.Linear(3, 1)
    opt = torch.optim.SGD(m.parameters(), lr=0.0)                # lr 0: the weights never move
    x, y = torch.randn(8, 3), torch.randn(8, 1)
    G.train_step(m, x, y, opt, F.mse_loss, clip=1e9)
    g1 = m.weight.grad.clone()
    G.train_step(m, x, y, opt, F.mse_loss, clip=1e9)
    torch.testing.assert_close(m.weight.grad, g1)                # not 2 * g1


def test_train_step_clips_before_the_update():
    torch.manual_seed(2)
    m = nn.Linear(3, 1)
    opt = torch.optim.SGD(m.parameters(), lr=1.0)
    x, y = torch.randn(8, 3) * 10, torch.randn(8, 1) * 10       # huge gradients
    before = torch.cat([p.detach().flatten().clone() for p in m.parameters()])
    G.train_step(m, x, y, opt, F.mse_loss, clip=0.5)
    after = torch.cat([p.detach().flatten() for p in m.parameters()])
    assert (after - before).norm().item() == pytest.approx(0.5, rel=1e-4)   # lr 1 * clipped grad


def test_evaluate_is_deterministic_graph_free_and_restores_mode():
    torch.manual_seed(3)
    m = nn.Sequential(nn.Linear(6, 32), nn.Dropout(0.5), nn.Linear(32, 1))
    batches = [(torch.randn(16, 6), torch.randn(16, 1)) for _ in range(3)]
    loss_fn = lambda out, y: F.mse_loss(out, y)
    m.train()
    a, b = G.evaluate(m, batches, loss_fn), G.evaluate(m, batches, loss_fn)
    assert a == pytest.approx(b)                                 # dropout off
    assert m.training                                            # back in train mode
    m.eval()
    G.evaluate(m, batches, loss_fn)
    assert not m.training                                        # and eval stays eval
    seen = []
    def grad_check(out, y):
        seen.append(out.requires_grad)
        return F.mse_loss(out, y)
    G.evaluate(m, batches, grad_check)
    assert seen and not any(seen)                                # no autograd graph


def test_sample_next_respects_top_k_and_temperature():
    g = torch.Generator().manual_seed(0)
    logits = torch.tensor([[0.0, 5.0, 4.0, -1.0, 3.0]]).repeat(2000, 1)
    s = G.sample_next(logits, temperature=1.0, top_k=2, generator=g)
    assert set(s.tolist()) <= {1, 2}
    frac1 = (s == 1).float().mean().item()
    assert frac1 == pytest.approx(math.e / (math.e + 1), abs=0.03)
    cold = G.sample_next(logits[:50], temperature=0.01, generator=g)
    assert (cold == 1).all()
