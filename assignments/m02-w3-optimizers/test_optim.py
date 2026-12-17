import math

import pytest
import torch

import optim as O

torch.set_default_dtype(torch.float64)


def run(opt_cls, kwargs, steps=50):
    torch.manual_seed(0)
    model = torch.nn.Sequential(torch.nn.Linear(5, 8), torch.nn.Tanh(), torch.nn.Linear(8, 1))
    opt = opt_cls(model.parameters(), **kwargs)
    g = torch.Generator().manual_seed(1)
    for _ in range(steps):
        x = torch.randn(16, 5, generator=g)
        y = x.sum(1, keepdim=True).sin()
        loss = ((model(x) - y) ** 2).mean()
        opt.zero_grad()
        loss.backward()
        opt.step()
    return [p.detach().clone() for p in model.parameters()]


CASES = [
    (O.SGD, torch.optim.SGD, dict(lr=0.05)),
    (O.SGD, torch.optim.SGD, dict(lr=0.05, momentum=0.9)),
    (O.SGD, torch.optim.SGD, dict(lr=0.05, momentum=0.9, nesterov=True)),
    (O.SGD, torch.optim.SGD, dict(lr=0.05, momentum=0.9, weight_decay=0.01)),
    (O.RMSprop, torch.optim.RMSprop, dict(lr=0.01, alpha=0.9)),
    (O.Adam, torch.optim.Adam, dict(lr=0.01)),
    (O.Adam, torch.optim.Adam, dict(lr=0.01, weight_decay=0.1)),
    (O.AdamW, torch.optim.AdamW, dict(lr=0.01, weight_decay=0.1)),
]


@pytest.mark.parametrize("mine,ref,kw", CASES, ids=[f"{c[0].__name__}-{c[2]}" for c in CASES])
def test_matches_torch(mine, ref, kw):
    a, b = run(mine, kw), run(ref, kw)
    for pa, pb in zip(a, b):
        assert torch.allclose(pa, pb, atol=1e-6), (pa - pb).abs().max()


def test_warmup_cosine():
    f = lambda s: O.warmup_cosine(s, warmup=10, total=110, max_lr=1.0, min_lr=0.1)
    assert math.isclose(f(0), 0.1) and math.isclose(f(9), 1.0)
    assert math.isclose(f(60), 0.1 + 0.9 * 0.5, rel_tol=1e-9)
    assert math.isclose(f(110), 0.1) and math.isclose(f(500), 0.1)
    assert all(f(s) >= f(s + 1) for s in range(10, 120))


def test_bytes_per_param():
    assert O.bytes_per_param("adam") == 16
    assert O.bytes_per_param("sgd") == 8
    assert O.bytes_per_param("momentum") == 12
    assert O.bytes_per_param("adam", mixed_precision=True) == 16
