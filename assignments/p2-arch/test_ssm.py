import numpy as np
import pytest

import ssm


def test_expm():
    rng = np.random.default_rng(0)
    S = rng.normal(size=(4, 4)); S = S + S.T
    w, V = np.linalg.eigh(S)
    np.testing.assert_allclose(ssm.expm(S), V @ np.diag(np.exp(w)) @ V.T, rtol=1e-9)
    N = np.array([[0.0, 1.0], [0.0, 0.0]])
    np.testing.assert_allclose(ssm.expm(3 * N), [[1, 3], [0, 1]])
    R = np.array([[0.0, -np.pi], [np.pi, 0.0]])
    np.testing.assert_allclose(ssm.expm(R), -np.eye(2), atol=1e-10)      # rotation by pi


def hippo_like(N, rng):
    A = -np.diag(np.arange(1, N + 1, dtype=float)) + 0.1 * rng.normal(size=(N, N))
    return A, rng.normal(size=N), rng.normal(size=N)


def test_discretizations_agree_for_small_steps():
    rng = np.random.default_rng(1)
    A, B, C = hippo_like(4, rng)
    Az, Bz = ssm.discretize_zoh(A, B, 1e-3)
    Ab, Bb = ssm.discretize_bilinear(A, B, 1e-3)
    np.testing.assert_allclose(Az, Ab, atol=1e-7); np.testing.assert_allclose(Bz, Bb, atol=1e-7)
    Az1, Bz1 = ssm.discretize_zoh(A, B, 0.1)
    np.testing.assert_allclose(Bz1, np.linalg.solve(A, (Az1 - np.eye(4)) @ B), atol=1e-10)
    Z, Zb = ssm.discretize_zoh(np.zeros((2, 2)), np.ones(2), 0.5)     # singular A: Bd = dt B
    np.testing.assert_allclose(Zb, [0.5, 0.5])


def test_recurrent_and_convolutional_modes_agree():
    rng = np.random.default_rng(2)
    A, B, C = hippo_like(6, rng)
    Ad, Bd = ssm.discretize_bilinear(A, B, 0.05)
    u = rng.normal(size=300)
    y_rec = ssm.ssm_scan(Ad, Bd, C, u)
    y_conv = ssm.causal_conv(u, ssm.ssm_kernel(Ad, Bd, C, len(u)))
    np.testing.assert_allclose(y_rec, y_conv, atol=1e-9)
    y_c = ssm.causal_conv(u[:5], np.array([1.0, 2.0, 0, 0, 0]))
    np.testing.assert_allclose(y_c, [u[0], u[1] + 2 * u[0], u[2] + 2 * u[1], u[3] + 2 * u[2], u[4] + 2 * u[3]])


def test_s4d_kernel():
    rng = np.random.default_rng(3)
    Lam = -0.5 + 1j * np.pi * np.arange(4)
    B, C = np.ones(4, dtype=complex), rng.normal(size=4) + 1j * rng.normal(size=4)
    K = ssm.s4d_kernel(Lam, B, C, 0.1, 50)
    Ad, Bd = ssm.discretize_zoh(np.diag(Lam), B, 0.1)
    np.testing.assert_allclose(K, np.real(ssm.ssm_kernel(Ad, Bd, C, 50)), atol=1e-10)


def test_selective_scan():
    rng = np.random.default_rng(4)
    L, N = 40, 3
    A = -np.array([0.5, 1.0, 2.0]); u = rng.normal(size=L)
    B, C = np.tile(rng.normal(size=N), (L, 1)), np.tile(rng.normal(size=N), (L, 1))
    y = ssm.selective_scan(u, np.full(L, 0.1), A, B, C)
    y_lti = ssm.ssm_scan(np.diag(np.exp(0.1 * A)), 0.1 * B[0], C[0], u)   # constant delta = a plain SSM
    np.testing.assert_allclose(y, y_lti, atol=1e-12)
    delta = np.full(L, 0.1); delta[20] = 50.0                              # a big step forgets the past
    u2 = u.copy(); u2[:20] += 5.0
    ya, yb = ssm.selective_scan(u, delta, A, B, C), ssm.selective_scan(u2, delta, A, B, C)
    assert np.abs(ya[:20] - yb[:20]).max() > 0.1
    np.testing.assert_allclose(ya[21:], yb[21:], atol=1e-8)


def test_parallel_scan_matches_sequential():
    rng = np.random.default_rng(5)
    for L in [1, 7, 64, 100]:
        a, b = rng.uniform(0.5, 1.0, (L, 3)), rng.normal(size=(L, 3))
        np.testing.assert_allclose(ssm.parallel_scan(a, b), ssm.sequential_scan(a, b), atol=1e-12)
    np.testing.assert_allclose(ssm.sequential_scan(np.ones(4), np.ones(4)), [1, 2, 3, 4])
