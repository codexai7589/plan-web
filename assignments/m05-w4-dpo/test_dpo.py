import math

import torch

from dpo import bradley_terry_loss, dpo_loss, sequence_logprob


def test_sequence_logprob():
    logits = torch.log(torch.tensor([[[0.5, 0.25, 0.25], [0.1, 0.8, 0.1], [0.2, 0.2, 0.6]]]))
    labels = torch.tensor([[0, 1, 2]])
    mask = torch.tensor([[0, 1, 1]])
    out = sequence_logprob(logits, labels, mask)
    assert out.shape == (1,)
    assert torch.isclose(out[0], torch.tensor(math.log(0.8) + math.log(0.6)))


def test_bradley_terry():
    rc, rr = torch.tensor([2.0, 0.0]), torch.tensor([1.0, 0.0])
    expected = (-math.log(1 / (1 + math.exp(-1))) + math.log(2)) / 2
    assert torch.isclose(bradley_terry_loss(rc, rr), torch.tensor(expected))
    assert torch.isfinite(bradley_terry_loss(torch.tensor([-1000.0]), torch.tensor([1000.0])))


def test_dpo_values():
    pc, pr = torch.tensor([-10.0, -12.0]), torch.tensor([-11.0, -11.0])
    rc, rr = torch.tensor([-10.5, -12.0]), torch.tensor([-10.5, -11.5])
    loss, cr, rj = dpo_loss(pc, pr, rc, rr, beta=0.5)
    assert torch.allclose(cr, torch.tensor([0.25, 0.0])) and torch.allclose(rj, torch.tensor([-0.25, 0.25]))
    logits = torch.tensor([0.5, -0.25])
    expected = -torch.nn.functional.logsigmoid(logits).mean()
    assert torch.isclose(loss, expected)


def test_dpo_equal_policy_is_log2_and_gradient_direction():
    x = torch.tensor([-5.0, -7.0])
    loss, _, _ = dpo_loss(x, x, x, x, beta=0.1)
    assert torch.isclose(loss, torch.tensor(math.log(2)))
    pc = torch.tensor([-5.0], requires_grad=True)
    pr = torch.tensor([-5.0], requires_grad=True)
    loss, _, _ = dpo_loss(pc, pr, torch.tensor([-5.0]), torch.tensor([-5.0]))
    loss.backward()
    assert pc.grad.item() < 0 < pr.grad.item(), "loss must fall when chosen logp rises / rejected falls"
