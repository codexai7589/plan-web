import itertools

import numpy as np
import pytest

import coding as C


def test_huffman():
    dyadic = [0.5, 0.25, 0.125, 0.125]
    code = C.huffman_code(dyadic)
    assert C.expected_length(code, dyadic) == pytest.approx(C.entropy_bits(dyadic))   # optimal and = H
    rng = np.random.default_rng(0)
    for _ in range(20):
        p = rng.dirichlet(np.ones(7))
        code = C.huffman_code(p)
        words = list(code.values())
        assert all(not b.startswith(a) for a in words for b in words if a != b)       # prefix-free
        H = C.entropy_bits(p)
        assert H <= C.expected_length(code, p) < H + 1
        assert sum(2.0 ** -len(w) for w in words) == pytest.approx(1.0)               # complete (Kraft = 1)


def bigram(prev):
    """A toy model over {0: 'a', 1: 'b', 2: 'c'}: after 'a', 'b' is likely."""
    return [1, 1, 1] if prev is None else ([1, 8, 1] if prev == 0 else [6, 2, 2])


def test_arithmetic_coding_round_trip_and_length():
    rng = np.random.default_rng(1)
    for n in [1, 5, 40]:
        seq = [int(v) for v in rng.integers(0, 3, n)]
        bits = C.arithmetic_encode(seq, bigram)
        assert set(bits) <= {"0", "1"}
        assert C.arithmetic_decode(bits, n, bigram) == seq
        assert len(bits) <= C.model_code_length(seq, bigram) + 2              # within 2 bits of the ideal
    likely = [0, 1] * 20                                                       # what the model expects
    assert len(C.arithmetic_encode(likely, bigram)) < 0.5 * 40 * np.log2(3)  # beats a uniform code


def test_channel_capacity_and_repetition():
    assert C.binary_entropy(0.5) == 1.0 and C.binary_entropy(0.0) == 0.0
    assert C.bsc_capacity(0.1) == pytest.approx(0.531, abs=1e-3)
    assert C.bsc_capacity(0.5) == 0.0
    assert C.repetition_error(3, 0.1) == pytest.approx(0.028)
    assert C.repetition_error(5, 0.1) < C.repetition_error(3, 0.1) < 0.1
    rng = np.random.default_rng(2)
    sent = rng.integers(0, 2, 200000)
    got = C.bsc(sent, 0.1, rng)
    assert np.mean(got != sent) == pytest.approx(0.1, abs=0.005)


def test_hamming74():
    np.testing.assert_array_equal(C.hamming74_encode([1, 0, 0, 0]), [1, 0, 0, 0, 1, 0, 1])
    for s in itertools.product([0, 1], repeat=4):                              # every single error is corrected
        t = C.hamming74_encode(s)
        assert not (C.H74 @ t % 2).any()
        np.testing.assert_array_equal(C.hamming74_decode(t), s)
        for j in range(7):
            r = t.copy(); r[j] ^= 1
            np.testing.assert_array_equal(C.hamming74_decode(r), s)
    rng = np.random.default_rng(3)
    errs = 0
    for _ in range(4000):
        s = rng.integers(0, 2, 4)
        errs += np.sum(C.hamming74_decode(C.bsc(C.hamming74_encode(s), 0.1, rng)) != s)
    assert 0.05 < errs / 16000 < 0.09                                          # MacKay: p_b ≈ 0.07 at f = 0.1
