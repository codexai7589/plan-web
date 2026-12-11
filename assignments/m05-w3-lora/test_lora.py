import torch
import torch.nn as nn

from lora import LoRALinear, count_trainable, inject_lora


def test_init_equals_base_and_frozen():
    torch.manual_seed(0)
    base = nn.Linear(16, 12)
    m = LoRALinear(base, r=4, alpha=8)
    x = torch.randn(3, 16)
    assert torch.allclose(m(x), base(x))
    assert m.A.shape == (4, 16) and m.B.shape == (12, 4)
    assert not base.weight.requires_grad and not base.bias.requires_grad
    assert count_trainable(m) == 4 * 16 + 12 * 4


def test_lora_math_and_merge():
    torch.manual_seed(0)
    base = nn.Linear(16, 12)
    m = LoRALinear(base, r=4, alpha=8)
    with torch.no_grad():
        m.B.normal_()
    x = torch.randn(5, 16)
    expected = base(x) + (x @ m.A.T @ m.B.T) * 2.0
    y = m(x)
    assert torch.allclose(y, expected, atol=1e-5)
    w0 = base.weight.clone()
    m.merge()
    assert torch.allclose(m(x), y, atol=1e-5)
    m.unmerge()
    assert torch.allclose(base.weight, w0, atol=1e-6) and torch.allclose(m(x), y, atol=1e-5)


def test_gradients_only_reach_lora():
    torch.manual_seed(0)
    m = LoRALinear(nn.Linear(8, 8), r=2, alpha=2)
    m(torch.randn(4, 8)).sum().backward()
    assert m.A.grad is not None and m.B.grad is not None and m.base.weight.grad is None


def test_inject():
    class Attn(nn.Module):
        def __init__(self):
            super().__init__()
            self.q_proj, self.k_proj, self.v_proj = nn.Linear(8, 8), nn.Linear(8, 8), nn.Linear(8, 8)

    model = nn.Sequential(Attn(), Attn())
    inject_lora(model, ("q_proj", "v_proj"), r=2)
    assert isinstance(model[0].q_proj, LoRALinear) and isinstance(model[1].v_proj, LoRALinear)
    assert isinstance(model[0].k_proj, nn.Linear) and not isinstance(model[0].k_proj, LoRALinear)
    assert count_trainable(model) == 4 * (2 * 8 + 8 * 2)
