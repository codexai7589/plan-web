import math

import pytest
import torch

import moe as M

torch.manual_seed(0)
DT = torch.float64


def naive_moe(x, w_router, W1, W2, k, cap):
    """One token at a time: the definition the vectorized layer must match."""
    probs = (x @ w_router).softmax(-1)
    w, idx = probs.topk(k, dim=-1)
    w = w / w.sum(-1, keepdim=True)
    used = [0] * w_router.shape[1]
    y = torch.zeros_like(x)
    for j in range(k):               # first choices first
        for t in range(x.shape[0]):  # then token order
            e = int(idx[t, j])
            if used[e] < cap:
                used[e] += 1
                y[t] += w[t, j] * (torch.relu(x[t] @ W1[e]) @ W2[e])
    return y


def params(T=64, d=8, h=16, E=4):
    x = torch.randn(T, d, dtype=DT)
    return x, torch.randn(d, E, dtype=DT), torch.randn(E, d, h, dtype=DT) / 3, torch.randn(E, h, d, dtype=DT) / 4


def test_router():
    logits = torch.tensor([[1.0, 3.0, 2.0, 0.0], [0.0, 0.0, 5.0, 1.0]], dtype=DT)
    w, e, p = M.router(logits, 2)
    assert e.tolist() == [[1, 2], [2, 3]]
    torch.testing.assert_close(p.sum(-1), torch.ones(2, dtype=DT))
    torch.testing.assert_close(w.sum(-1), torch.ones(2, dtype=DT))
    w1, e1, p1 = M.router(logits, 1, renormalize=False)
    torch.testing.assert_close(w1[:, 0], p1.max(-1).values)


def test_load_balancing_loss_extremes():
    T, E = 64, 8
    uniform = torch.full((T, E), 1.0 / E, dtype=DT)
    round_robin = (torch.arange(T) % E).unsqueeze(1)
    assert math.isclose(M.load_balancing_loss(uniform, round_robin, E).item(), 1.0)
    collapsed = torch.zeros(T, E, dtype=DT)
    collapsed[:, 0] = 1.0
    assert math.isclose(M.load_balancing_loss(collapsed, torch.zeros(T, 1, dtype=torch.long), E).item(), E)
    # the gradient reaches the router logits through P (f is just counts)
    logits = torch.randn(T, E, dtype=DT, requires_grad=True)
    w, e, p = M.router(logits, 2)
    M.load_balancing_loss(p, e, E).backward()
    assert logits.grad is not None and logits.grad.abs().sum() > 0


def test_capacity():
    assert M.capacity(1024, 8, 2, 1.25) == 320
    assert M.capacity(10, 4, 1, 1.0) == 3


def test_dispatch_small_example():
    experts = torch.tensor([[0, 1], [0, 2], [0, 1], [1, 0]])
    pos = M.dispatch(experts, 3, cap=2)
    # first choices: t0->0 (slot 0), t1->0 (slot 1), t2->0 (full, dropped), t3->1 (slot 0)
    # second choices: t0->1 (slot 1), t1->2 (slot 0), t2->1 (full), t3->0 (full)
    assert pos.tolist() == [[0, 1], [1, 0], [-1, -1], [0, -1]]


def test_dispatch_slots_are_unique_and_bounded():
    T, E, k, cap = 500, 8, 2, 90
    experts = torch.stack([torch.randperm(E)[:k] for _ in range(T)])
    pos = M.dispatch(experts, E, cap)
    for e in range(E):
        slots = pos[(experts == e) & (pos >= 0)]
        assert len(slots) == min(cap, int((experts == e).sum()))
        assert sorted(slots.tolist()) == list(range(len(slots)))


@pytest.mark.parametrize("k,cf", [(1, None), (2, None), (2, 1.0), (1, 0.5), (3, 1.25)])
def test_moe_matches_naive_loop(k, cf):
    x, wr, W1, W2 = params()
    y, aux = M.moe_forward(x, wr, W1, W2, k=k, capacity_factor=cf)
    cap = x.shape[0] if cf is None else M.capacity(x.shape[0], wr.shape[1], k, cf)
    torch.testing.assert_close(y, naive_moe(x, wr, W1, W2, k, cap))
    assert aux.ndim == 0 and 0.0 < aux.item() <= wr.shape[1]


def test_gradients_reach_router_and_experts():
    x, wr, W1, W2 = params()
    for p in (wr, W1, W2):
        p.requires_grad_(True)
    y, aux = M.moe_forward(x, wr, W1, W2, k=2)
    (y.pow(2).mean() + 0.01 * aux).backward()
    assert all(p.grad is not None and p.grad.abs().sum() > 0 for p in (wr, W1, W2))


def test_aux_loss_fixes_a_collapsed_router():
    torch.manual_seed(1)
    T, d, E = 512, 16, 8
    x = torch.randn(T, d, dtype=DT)
    x[:, -1] = 1.0                                  # a constant feature the router can use as a bias
    wr = (0.1 * torch.randn(d, E, dtype=DT)).requires_grad_(True)
    with torch.no_grad():
        wr[-1, 0] = 6.0                             # start collapsed: almost every token picks expert 0
    _, e0, p0 = M.router(x @ wr, 1)
    start = M.load_balancing_loss(p0, e0, E).item()
    opt = torch.optim.Adam([wr], lr=0.05)
    for _ in range(300):
        w, e, p = M.router(x @ wr, 1)
        loss = M.load_balancing_loss(p, e, E)
        opt.zero_grad()
        loss.backward()
        opt.step()
    w, e, p = M.router(x @ wr, 1)
    load = torch.bincount(e[:, 0], minlength=E).to(DT)
    assert start > 0.8 * E
    assert M.load_balancing_loss(p, e, E).item() < 1.2
    assert load.max() < 1.5 * load.mean()           # the assignment asks for < 2x
