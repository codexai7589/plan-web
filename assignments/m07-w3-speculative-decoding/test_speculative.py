import math

import numpy as np
import pytest

import speculative as S

# A 4-token Markov chain: the next-token distribution depends only on the last token.
P = np.array([[0.10, 0.60, 0.20, 0.10],    # target
              [0.30, 0.10, 0.50, 0.10],
              [0.25, 0.25, 0.25, 0.25],
              [0.70, 0.10, 0.10, 0.10]])
Q = np.array([[0.50, 0.30, 0.20, 0.00],    # draft: never proposes token 3 after token 0
              [0.10, 0.20, 0.30, 0.40],
              [0.50, 0.10, 0.10, 0.30],
              [0.20, 0.50, 0.20, 0.10]])
p_fn = lambda seq: P[seq[-1]]
q_fn = lambda seq: Q[seq[-1]]


def test_acceptance_and_residual_small_example():
    p, q = np.array([0.5, 0.5, 0.0]), np.array([0.25, 0.25, 0.5])
    assert math.isclose(S.acceptance_rate(p, q), 0.5)
    np.testing.assert_allclose(S.residual(p, q), [0.5, 0.5, 0.0])
    np.testing.assert_allclose(S.residual(p, p), p)


def test_the_identity_behind_exactness():
    # P(output = x) = q(x)·min(1, p(x)/q(x)) + (1 - α)·residual(x) = min(p, q)(x) + (1 - α)·residual(x) = p(x)
    rng = np.random.default_rng(0)
    for _ in range(100):
        p, q = rng.dirichlet(np.ones(6)), rng.dirichlet(np.ones(6))
        alpha = S.acceptance_rate(p, q)
        np.testing.assert_allclose(np.minimum(p, q) + (1 - alpha) * S.residual(p, q), p, atol=1e-12)


def test_step_returns_between_1_and_k_plus_1_tokens():
    rng = np.random.default_rng(1)
    for k in (1, 3, 5):
        for _ in range(200):
            out = S.speculative_step(p_fn, q_fn, [0], k, rng)
            assert 1 <= len(out) <= k + 1 and all(0 <= t < 4 for t in out)


def test_first_token_distribution_is_exactly_the_target():
    rng = np.random.default_rng(2)
    n = 20000
    counts = np.bincount([S.speculative_step(p_fn, q_fn, [0], 3, rng)[0] for _ in range(n)], minlength=4)
    np.testing.assert_allclose(counts / n, P[0], atol=0.015)  # token 3 comes only from the residual


def test_two_token_joint_distribution_is_exactly_the_target():
    rng = np.random.default_rng(3)
    n = 20000
    joint = np.zeros((4, 4))
    for _ in range(n):
        (a, b), _ = S.generate(p_fn, q_fn, [0], 2, 2, rng)
        joint[a, b] += 1
    np.testing.assert_allclose(joint / n, P[0][:, None] * P, atol=0.015)


def greedy(prefix, n):
    seq = list(prefix)
    for _ in range(n):
        seq.append(int(np.argmax(p_fn(seq))))
    return seq[len(prefix):]


@pytest.mark.parametrize("k", [1, 2, 4, 7])
def test_greedy_speculation_equals_target_greedy(k):
    good = P.copy()
    good[2] = [0.2, 0.3, 0.3, 0.2]  # a draft that often agrees with the target, but not always
    tokens, passes = S.speculative_greedy(p_fn, lambda s: good[s[-1]], [0], 30, k)
    assert tokens == greedy([0], 30)
    assert passes <= 30
    # with a perfect draft every pass yields k + 1 tokens
    tokens, passes = S.speculative_greedy(p_fn, p_fn, [3], 30, k)
    assert tokens == greedy([3], 30) and passes == math.ceil(30 / (k + 1))


def test_expected_tokens_per_step():
    assert math.isclose(S.expected_tokens_per_step(0.8, 4), 3.3616)
    assert S.expected_tokens_per_step(0.0, 4) == 1.0
    assert S.expected_tokens_per_step(1.0, 4) == 5.0


def test_measured_speedup_matches_the_formula():
    p, q = np.array([0.5, 0.3, 0.2]), np.array([0.3, 0.4, 0.3])  # context-free, α = 0.8
    rng = np.random.default_rng(4)
    k, rounds = 4, 10000
    mean = np.mean([len(S.speculative_step(lambda s: p, lambda s: q, [0], k, rng)) for _ in range(rounds)])
    expected = S.expected_tokens_per_step(S.acceptance_rate(p, q), k)
    assert abs(mean - expected) / expected < 0.02
