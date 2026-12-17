import itertools
import math

import numpy as np
import pytest

import decoding as D


def random_model(V, seed=0):
    def next_logits(prefix):
        key = seed
        for t in prefix:
            key = key * 31 + t + 1
        return np.random.default_rng(key % 2 ** 32).normal(0, 2, V)
    return next_logits


def test_log_softmax_is_stable():
    x = np.array([1000.0, 1001.0, -np.inf])
    ls = D.log_softmax(x)
    assert np.isfinite(ls[:2]).all() and ls[2] == -np.inf
    np.testing.assert_allclose(np.exp(ls).sum(), 1.0)
    np.testing.assert_allclose(ls[:2], np.log([1 / (1 + math.e), math.e / (1 + math.e)]))


def test_greedy_stops_at_eos():
    def m(prefix):
        return np.array([0.0, 1.0, 5.0 if len(prefix) >= 3 else -5.0])   # token 2 = eos after 3 tokens
    assert D.greedy(m, [0], 10, eos=2) == [0, 1, 1, 2]
    assert D.greedy(m, [0], 2, eos=2) == [0, 1, 1]


def test_beam_of_one_is_greedy():
    m = random_model(5, seed=1)
    seq, score = D.beam_search(m, [0], beam=1, max_new=6)
    assert seq == D.greedy(m, [0], 6)
    assert math.isclose(score, D.sequence_logprob(m, [0], seq[1:]))


def test_wide_beam_is_exhaustive_search():
    V, L = 3, 4
    m = random_model(V, seed=2)
    best = max(itertools.product(range(V), repeat=L), key=lambda s: D.sequence_logprob(m, [1], s))
    seq, score = D.beam_search(m, [1], beam=V ** L, max_new=L)
    assert seq == [1] + list(best)
    assert math.isclose(score, D.sequence_logprob(m, [1], best))


def trap(prefix):
    if not prefix:
        return np.log([0.5, 0.4, 0.1])          # token 0 looks best...
    if prefix[0] == 0:
        return np.log([1 / 3, 1 / 3, 1 / 3])    # ...but leads nowhere
    return np.log([0.9, 0.05, 0.05])           # token 1 leads to a confident continuation


def test_beam_escapes_the_greedy_trap():
    g = D.greedy(trap, [], 2)
    seq, score = D.beam_search(trap, [], beam=2, max_new=2)
    assert g == [0, 0] and seq == [1, 0]
    assert math.isclose(score, math.log(0.4) + math.log(0.9))
    assert score > D.sequence_logprob(trap, [], g)


def chatty(prefix):
    p = [0.55, 1e-9, 0.45] if len(prefix) == 0 else [0.9, 1e-9, 0.1] if len(prefix) == 1 else [0.2, 1e-9, 0.8]
    return np.log(p)                            # token 2 = eos


def test_length_penalty_changes_the_winner():
    short, s0 = D.beam_search(chatty, [], beam=2, max_new=3, eos=2, alpha=0.0)
    assert short == [2] and math.isclose(s0, math.log(0.45), rel_tol=1e-6)      # raw log-prob loves short answers
    long, s1 = D.beam_search(chatty, [], beam=2, max_new=3, eos=2, alpha=1.0)
    assert long == [0, 0, 2]                                        # per-token score prefers the full answer
    assert math.isclose(s1, math.log(0.55) + math.log(0.9) + math.log(0.8), rel_tol=1e-6)


# ------------------------------------------------------------------ logit processors
def test_temperature():
    x = np.array([1.0, 3.0, 2.0])
    np.testing.assert_allclose(D.apply_temperature(x, 0.5), [2.0, 6.0, 4.0])
    g = D.apply_temperature(x, 0)
    assert g[1] == 0.0 and np.isinf(g[[0, 2]]).all()


def test_min_p_adapts_to_confidence():
    sure = np.log([0.6, 0.25, 0.1, 0.05])
    kept = np.isfinite(D.min_p_filter(sure, 0.2))
    assert kept.tolist() == [True, True, False, False]             # cut at 0.2 * 0.6 = 0.12
    flat = np.log([0.25, 0.25, 0.25, 0.25])
    assert np.isfinite(D.min_p_filter(flat, 0.2)).all()
    np.testing.assert_allclose(D.min_p_filter(sure, 0.2)[:2], sure[:2])


def test_repetition_and_frequency_penalties():
    np.testing.assert_allclose(D.repetition_penalty([2.0, -2.0, 1.0], [0, 1, 0], 2.0), [1.0, -4.0, 1.0])
    np.testing.assert_allclose(D.frequency_presence_penalty(np.zeros(3), [0, 0, 1], 0.5, 1.0), [-2.0, -1.5, 0.0])
    x = np.array([1.0, 1.0])
    D.repetition_penalty(x, [0], 2.0)
    assert x.tolist() == [1.0, 1.0]                                 # input not modified


def test_sample_matches_softmax():
    logits = np.array([1.0, 2.0, -np.inf, 0.0])
    rng = np.random.default_rng(0)
    draws = np.bincount([D.sample(logits, rng) for _ in range(20000)], minlength=4) / 20000
    p = np.exp(D.log_softmax(logits))
    assert draws[2] == 0.0
    np.testing.assert_allclose(draws, p, atol=0.015)


# ------------------------------------------------------------------ structured outputs
DIG, MINUS, JUNK, EOS = list(range(10)), 10, 11, 12
TRANS = {0: {**{d: 2 for d in DIG}, MINUS: 1}, 1: {d: 2 for d in DIG}, 2: {d: 2 for d in DIG}}   # -?[0-9]+


def int_dfa():
    return D.DFA(TRANS, start=0, accept={2})


def junk_lover(prefix):
    x = np.full(13, -1.0)
    x[JUNK], x[MINUS], x[7] = 5.0, 4.0, 3.0
    x[EOS] = len(prefix) + 0.5                  # wants to stop more and more
    return x


def test_dfa_basics():
    INT = int_dfa()
    assert INT.accepts([MINUS, 4, 2]) and INT.accepts([0])
    assert not INT.accepts([MINUS]) and not INT.accepts([]) and not INT.accepts([4, MINUS])
    assert INT.allowed(0, EOS) == DIG + [MINUS]
    assert INT.allowed(2, EOS) == DIG + [EOS]


def test_constrained_decoding_always_parses():
    INT = int_dfa()
    assert D.greedy(junk_lover, [], 3) == [JUNK] * 3              # unconstrained: garbage
    out, state = D.constrained_greedy(junk_lover, INT, [], max_new=10, eos=EOS)
    assert out == [MINUS, 7, 7] and state == 2 and INT.accepts(out)
    cut, st = D.constrained_greedy(junk_lover, INT, [], max_new=1, eos=EOS)
    assert cut == [MINUS] and st == 1                               # a tight budget can still truncate
