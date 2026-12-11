import math

import pytest
import torch

import ddpm as D

DT = torch.float64
BETAS = torch.linspace(1e-4, 0.02, 1000, dtype=DT)  # built here so each test checks one function of yours
AB = torch.cumprod(1 - BETAS, dim=0)


def test_linear_schedule():
    betas = D.linear_beta_schedule()
    assert betas.shape == (1000,) and betas.dtype == DT
    torch.testing.assert_close(betas, BETAS)
    ab = D.alpha_bar(betas)
    assert (ab[1:] < ab[:-1]).all()
    assert math.isclose(ab[-1].item(), 4.0358e-5, rel_tol=1e-3)  # x_T is almost pure noise


def test_cosine_schedule():
    s, T = 0.008, 1000
    betas = D.cosine_beta_schedule(T, s)
    assert betas.shape == (T,) and (betas > 0).all() and (betas <= 0.999).all()
    f = lambda t: math.cos(((t / T + s) / (1 + s)) * math.pi / 2) ** 2
    ab = D.alpha_bar(betas)
    for t in (1, 100, 500, 900):            # alpha_bar after t steps is ab[t - 1]
        assert math.isclose(ab[t - 1].item(), f(t) / f(0), rel_tol=1e-9)
    # it destroys information more slowly than the linear schedule in the middle
    assert ab[499] > D.alpha_bar(BETAS)[499]


def test_q_sample_closed_form():
    x0, noise = torch.randn(4, 3, 5, 5, dtype=DT), torch.randn(4, 3, 5, 5, dtype=DT)
    t = torch.tensor([0, 10, 500, 999])
    xt = D.q_sample(x0, t, noise, BETAS)
    for i in range(4):
        a = AB[t[i]]
        torch.testing.assert_close(xt[i], a.sqrt() * x0[i] + (1 - a).sqrt() * noise[i])


def test_closed_form_equals_running_the_chain():
    g = torch.Generator().manual_seed(0)
    n, steps = 20000, 300
    x = torch.full((n,), 1.5, dtype=DT)
    for s in range(steps):                  # x_{s} = sqrt(1 - beta_s) x_{s-1} + sqrt(beta_s) eps
        x = (1 - BETAS[s]).sqrt() * x + BETAS[s].sqrt() * torch.randn(n, generator=g, dtype=DT)
    a = D.alpha_bar(BETAS)[steps - 1]
    assert abs(x.mean().item() - a.sqrt().item() * 1.5) < 0.03
    assert abs(x.var().item() - (1 - a).item()) < 0.04


@pytest.mark.parametrize("t", [0, 1, 10, 500, 999])
def test_posterior_is_gaussian_conditioning(t):
    x0, xt = torch.randn(3, 2, dtype=DT), torch.randn(3, 2, dtype=DT)
    mean, var = D.posterior_mean_var(x0, xt, torch.full((3,), t), BETAS)
    a_t, ab_t = 1 - BETAS[t].item(), AB[t].item()
    ab_prev = AB[t - 1].item() if t > 0 else 1.0
    # (x_{t-1}, x_t) given x0 is jointly Gaussian; condition on x_t
    cov = math.sqrt(a_t) * (1 - ab_prev)
    exp_mean = math.sqrt(ab_prev) * x0 + cov / (1 - ab_t) * (xt - math.sqrt(ab_t) * x0)
    exp_var = (1 - ab_prev) - cov ** 2 / (1 - ab_t)
    torch.testing.assert_close(mean, exp_mean)
    assert var.shape == (3, 1)
    torch.testing.assert_close(var, torch.full((3, 1), exp_var, dtype=DT), atol=1e-12, rtol=1e-9)


def test_predict_x0_and_p_mean_are_consistent():
    x0, eps = torch.randn(5, 4, dtype=DT), torch.randn(5, 4, dtype=DT)
    t = torch.tensor([0, 3, 250, 700, 999])
    xt = D.q_sample(x0, t, eps, BETAS)
    torch.testing.assert_close(D.predict_x0(xt, t, eps, BETAS), x0)
    # the eps-parameterized mean is the posterior mean evaluated at the predicted x0
    mean, _ = D.posterior_mean_var(D.predict_x0(xt, t, eps, BETAS), xt, t, BETAS)
    torch.testing.assert_close(D.p_mean_from_eps(xt, t, eps, BETAS), mean)


C = torch.tensor([0.7, -1.3], dtype=DT)  # a dataset with a single point


def oracle_delta(x, t):
    a = AB[t].view(-1, 1)
    return (x - a.sqrt() * C) / (1 - a).sqrt()


def oracle_pm1(x, t):
    """Data = -1 or +1 with equal probability: E[x0 | x_t] = tanh(sqrt(ab) x_t / (1 - ab))."""
    a = AB[t].view(-1, 1)
    return (x - a.sqrt() * torch.tanh(a.sqrt() * x / (1 - a))) / (1 - a).sqrt()


def test_loss():
    x0 = C.expand(4096, 2)
    assert D.ddpm_loss(oracle_delta, x0, BETAS, torch.Generator().manual_seed(0)).item() < 1e-12
    zero = D.ddpm_loss(lambda x, t: torch.zeros_like(x), x0, BETAS, torch.Generator().manual_seed(0)).item()
    assert abs(zero - 1.0) < 0.05           # E[noise²] = 1
    half = lambda x, t: 0.5 * x
    l1 = D.ddpm_loss(half, x0, BETAS, torch.Generator().manual_seed(1))
    l2 = D.ddpm_loss(half, x0, BETAS, torch.Generator().manual_seed(1))
    assert l1.item() == l2.item()           # t and noise both come from the generator


def test_loss_trains_a_model():
    model = torch.nn.Linear(2, 2).double()
    x0 = C.expand(256, 2)
    loss = D.ddpm_loss(lambda x, t: model(x), x0, BETAS, torch.Generator().manual_seed(0))
    loss.backward()
    assert model.weight.grad is not None and model.weight.grad.abs().sum() > 0


def test_sampling_with_the_oracle_lands_on_the_data():
    x = D.sample(oracle_delta, (64, 2), BETAS, torch.Generator().manual_seed(0))
    torch.testing.assert_close(x, C.expand(64, 2), atol=1e-6, rtol=0)


def test_sampling_two_modes_in_the_right_proportion():
    x = D.sample(oracle_pm1, (4000, 1), BETAS, torch.Generator().manual_seed(0))
    assert (x.abs() - 1).abs().max().item() < 1e-6     # every sample is a data point
    assert 0.46 < (x > 0).double().mean().item() < 0.54
