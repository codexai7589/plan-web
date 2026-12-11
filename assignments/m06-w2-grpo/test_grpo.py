"""Run: pytest -q   (expected values were computed by hand / from a reference implementation)"""
import pytest
import torch

from grpo import countdown_reward, group_advantages, grpo_loss, kl_k3


def test_group_advantages():
    r = torch.tensor([[1.0, 0.0, 0.0, 1.0], [0.5, 0.5, 0.5, 0.5]])
    a = group_advantages(r)
    assert torch.allclose(a[0], torch.tensor([0.86588, -0.86588, -0.86588, 0.86588]), atol=1e-4)
    # all-equal group -> zero advantage, and no NaN thanks to eps
    assert torch.allclose(a[1], torch.zeros(4)) and not torch.isnan(a).any()
    a2 = group_advantages(r, normalize_std=False)
    assert torch.allclose(a2[0], torch.tensor([0.5, -0.5, -0.5, 0.5]))


def test_kl_k3():
    k = kl_k3(torch.tensor([-1.0, -2.0]), torch.tensor([-1.0, -1.5]))
    assert torch.allclose(k, torch.tensor([0.0, 0.148721]), atol=1e-5)
    x = torch.randn(1000)
    assert (kl_k3(x, x + torch.randn(1000)) >= -1e-7).all()


LP = torch.tensor([[-1.0, -0.5, -2.0], [-0.3, -0.7, -1.0]])
OLD = torch.tensor([[-1.1, -0.5, -1.5], [-0.3, -0.9, -1.0]])
REF = torch.tensor([[-1.0, -0.6, -2.0], [-0.4, -0.7, -1.2]])
ADV = torch.tensor([1.0, -0.5])
MASK = torch.tensor([[1.0, 1.0, 0.0], [1.0, 1.0, 1.0]])


@pytest.mark.parametrize("loss_type,expected", [("grpo", -0.257637), ("dr_grpo", -0.082222), ("token", -0.098667)])
def test_grpo_loss_aggregations(loss_type, expected):
    loss = grpo_loss(LP, OLD, REF, ADV, MASK, clip_eps=0.2, beta=0.04, loss_type=loss_type)
    assert loss.dim() == 0
    assert loss.item() == pytest.approx(expected, abs=1e-5)


def test_grpo_loss_masked_tokens_have_no_grad():
    lp = LP.clone().requires_grad_(True)
    grpo_loss(lp, OLD, REF, ADV, MASK).backward()
    assert lp.grad[0, 2] == 0  # masked-out token
    assert lp.grad[0, 0] != 0


def test_countdown_reward():
    assert countdown_reward("<answer>(3+5)*2</answer>", [3, 5, 2], 16) == 1.0
    assert countdown_reward("think... <answer> 2*(5+3) </answer>", [3, 5, 2], 16) == 1.0
    assert countdown_reward("<answer>3*5+2</answer>", [3, 5, 2], 16) == 0.1   # wrong value
    assert countdown_reward("<answer>3+5</answer>", [3, 5, 2], 16) == 0.1     # number unused
    assert countdown_reward("<answer>8*2</answer>", [3, 5, 2], 16) == 0.1     # number not given
    assert countdown_reward("<answer>__import__('os')</answer>", [3, 5, 2], 16) == 0.1  # never eval this
    assert countdown_reward("16", [3, 5, 2], 16) == 0.0                       # no tag
