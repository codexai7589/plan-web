import numpy as np

import scaling as S


def test_six_n_d():
    # Chinchilla: 70B parameters on 1.4T tokens
    assert np.isclose(S.train_flops(70e9, 1.4e12), 5.88e23)
    assert np.isclose(S.tokens_per_param(70e9, 1.4e12), 20.0)
    # GPT-3 175B on 300B tokens: ~3.14e23 FLOPs, the number in the GPT-3 paper
    assert np.isclose(S.train_flops(175e9, 300e9), 3.15e23)


def test_power_law_fit_recovers_parameters():
    x = np.logspace(6, 10, 12)
    a, b = S.fit_power_law(x, 3.0 * x ** -0.076)  # Kaplan's L(N) exponent
    assert np.isclose(a, 3.0) and np.isclose(b, -0.076)
    noisy = 3.0 * x ** -0.076 * np.exp(np.random.default_rng(0).normal(0, 0.01, x.size))
    a2, b2 = S.fit_power_law(x, noisy)
    assert abs(b2 + 0.076) < 0.01


def test_chinchilla_loss_values():
    # E is the irreducible loss: infinite N and D leave only E
    assert np.isclose(S.chinchilla_loss(1e30, 1e30), 1.69, atol=1e-6)
    L = S.chinchilla_loss(70e9, 1.4e12)
    assert 1.9 < L < 2.0  # Chinchilla's predicted loss is ~1.94 nats
    assert S.chinchilla_loss(1e9, 20e9) > S.chinchilla_loss(2e9, 20e9)  # bigger model, lower loss


def test_exponents_match_the_paper():
    a, b = S.optimal_exponents()
    assert abs(a - 0.46) < 0.01 and abs(b - 0.54) < 0.01  # Chinchilla Table 2, Approach 3
    assert np.isclose(a + b, 1.0)  # N·D ∝ C, so the exponents must add up to 1


def test_closed_form_matches_brute_force():
    for C in (1e19, 1e21, 5.76e23):
        N, D = S.compute_optimal(C)
        assert np.isclose(6 * N * D, C)  # on the budget
        grid = np.logspace(np.log10(N) - 1, np.log10(N) + 1, 4001)
        best = grid[np.argmin(S.chinchilla_loss(grid, C / (6 * grid)))]
        assert abs(np.log(best / N)) < 0.01


def test_scaling_up_the_budget():
    (N1, D1), (N2, D2) = S.compute_optimal(1e21), S.compute_optimal(1e22)
    a, b = S.optimal_exponents()
    assert np.isclose(N2 / N1, 10 ** a) and np.isclose(D2 / D1, 10 ** b)


def test_isoflop_vertex():
    Ns = np.logspace(7, 9, 9)
    losses = 2.5 + 0.08 * (np.log(Ns) - np.log(1.3e8)) ** 2  # a parabola in log N centred at 130M
    assert np.isclose(S.isoflop_minimum(Ns, losses), 1.3e8, rtol=1e-6)
    # and on curves made from the Chinchilla fit itself, it finds the closed-form optimum
    C = 1e20
    Ns = np.logspace(8, 9.4, 15)
    N_opt = S.isoflop_minimum(Ns, S.chinchilla_loss(Ns, C / (6 * Ns)))
    assert abs(np.log(N_opt / S.compute_optimal(C)[0])) < 0.05
