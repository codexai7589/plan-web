import math

import pytest
import torch
import torch.nn as nn
import torch.nn.functional as F

import compress as K


# ------------------------------------------------------------------ distillation
def test_kd_loss_matches_the_formula():
    torch.manual_seed(0)
    s, t, y = torch.randn(8, 5), torch.randn(8, 5), torch.randint(0, 5, (8,))
    T, a = 3.0, 0.7
    pt, ls = torch.softmax(t / T, -1), torch.log_softmax(s / T, -1)
    kl = (pt * (pt.log() - ls)).sum(-1).mean()
    torch.testing.assert_close(K.kd_loss(s, t, y, T, a), a * T * T * kl + (1 - a) * F.cross_entropy(s, y))
    torch.testing.assert_close(K.kd_loss(s, t, y, T, 0.0), F.cross_entropy(s, y))
    assert K.kd_loss(t, t, y, T, 1.0).abs().item() < 1e-6                # student == teacher: no soft loss


def test_kd_t_squared_keeps_gradients_comparable():
    torch.manual_seed(1)
    t = torch.randn(64, 10) * 0.5
    norms = []
    for T in (4.0, 8.0):
        s = (torch.randn(64, 10) * 0.5).requires_grad_()
        K.kd_loss(s, t, torch.zeros(64, dtype=torch.long), T, 1.0).backward()
        norms.append(s.grad.norm().item())
    assert 0.7 < norms[0] / norms[1] < 1.4                                # without T^2 this ratio would be ~4


def test_kd_does_not_train_the_teacher():
    s, t = torch.randn(4, 3, requires_grad=True), torch.randn(4, 3, requires_grad=True)
    K.kd_loss(s, t, torch.tensor([0, 1, 2, 0])).backward()
    assert t.grad is None and s.grad is not None


def test_sequence_kd_ignores_masked_tokens():
    torch.manual_seed(2)
    s, t = torch.randn(2, 6, 11), torch.randn(2, 6, 11)
    mask = torch.tensor([[1, 1, 1, 0, 0, 0], [1, 1, 1, 1, 1, 0]], dtype=torch.bool)
    base = K.seq_kd_loss(s, t, mask)
    s2 = s.clone()
    s2[~mask] = torch.randn(int((~mask).sum()), 11) * 10
    torch.testing.assert_close(K.seq_kd_loss(s2, t, mask), base)
    pt, ls = torch.softmax(t, -1), torch.log_softmax(s, -1)
    per_tok = (pt * (pt.log() - ls)).sum(-1)
    torch.testing.assert_close(base, per_tok[mask].mean())


def test_feature_loss():
    proj = nn.Identity()
    a, b = torch.randn(3, 4), torch.randn(3, 4)
    torch.testing.assert_close(K.feature_loss(a, b, proj), ((a - b) ** 2).mean())


# ------------------------------------------------------------------ number formats
def test_fp16_range_from_the_bit_layout():
    big, tiny, sub = K.fp16_range()
    assert big == torch.finfo(torch.float16).max == 65504.0
    assert tiny == torch.finfo(torch.float16).tiny
    assert sub == 2.0 ** -24
    assert torch.tensor(1e-8).half().item() == 0.0                        # a small gradient underflows...
    assert torch.tensor(1e-8 * 2 ** 16).half().item() > 0                 # ...unless the loss is scaled
    assert torch.isinf(torch.tensor(70000.0).half())


def test_round_to_bf16_matches_torch():
    torch.manual_seed(3)
    x = torch.cat([torch.randn(10000) * 10 ** torch.randint(-20, 20, (10000,)).float(),
                   torch.tensor([0.0, -0.0, 1.0, -1.0, 3.0e38, 1e-40])])
    # exact ties: low 16 bits = 0x8000, both even and odd kept parts
    ties = torch.tensor([0x3F808000, 0x3F818000, -0x40808000 & 0xFFFFFFFF], dtype=torch.int64)
    ties = torch.where(ties >= 2 ** 31, ties - 2 ** 32, ties).to(torch.int32).view(torch.float32)
    x = torch.cat([x, ties])
    torch.testing.assert_close(K.round_to_bf16(x), x.to(torch.bfloat16).float(), rtol=0, atol=0)


def test_loss_scaler_schedule():
    sc = K.DynamicLossScaler(init_scale=1024.0, growth_interval=3)
    assert sc.update(found_inf=True) is True and sc.scale == 512.0       # overflow: back off, skip
    for _ in range(2):
        assert sc.update(False) is False
    assert sc.scale == 512.0
    sc.update(False)
    assert sc.scale == 1024.0                                             # 3 good steps in a row: grow
    sc.update(False)
    sc.update(True)
    sc.update(False)
    sc.update(False)
    assert sc.scale == 512.0                                              # the counter was reset by the overflow
    g = [torch.tensor([1024.0, 2048.0]), torch.tensor([3.0])]
    sc2 = K.DynamicLossScaler(init_scale=1024.0)
    assert sc2.unscale_(g) is False and g[0].tolist() == [1.0, 2.0]
    assert sc2.unscale_([torch.tensor([float("inf")])]) is True
    assert sc2.scale_loss(torch.tensor(2.0)).item() == 2048.0


# ------------------------------------------------------------------ pruning
def test_magnitude_mask():
    w = torch.tensor([[0.1, -3.0, 0.5], [2.0, -0.2, 0.05]])
    m = K.magnitude_mask(w, 0.5)
    assert m.tolist() == [[False, True, True], [True, False, False]]
    big = torch.randn(100, 100)
    assert K.magnitude_mask(big, 0.9).sum().item() == 1000
    kept = big.abs()[K.magnitude_mask(big, 0.9)]
    assert kept.min() >= big.abs()[~K.magnitude_mask(big, 0.9)].max()


def test_structured_and_two_four():
    w = torch.tensor([[1.0, 1.0], [0.1, 0.1], [5.0, -5.0], [0.0, 0.3]])
    assert K.row_l1_mask(w, 0.5).tolist() == [True, False, True, False]
    x = torch.tensor([[0.1, -0.9, 0.5, 0.2, 3.0, 2.0, -1.0, 0.0]])
    assert K.two_four_mask(x).int().tolist() == [[0, 1, 1, 0, 1, 1, 0, 0]]
    r = torch.randn(16, 64)
    m = K.two_four_mask(r)
    assert (m.view(-1, 4).sum(1) == 2).all() and m.float().mean().item() == 0.5
