import math

import numpy as np
import pytest

import info as I


def test_entropy():
    assert I.entropy([0.5, 0.5]) == pytest.approx(1.0)
    assert I.entropy([1.0, 0.0]) == 0.0
    assert I.entropy(np.ones(8) / 8) == pytest.approx(3.0)
    assert I.entropy(np.ones(27) / 27, base=math.e) == pytest.approx(math.log(27))   # a uniform char model: ln 27 nats
    assert I.entropy([0.9, 0.1]) == pytest.approx(0.4689955935892812)


def test_cross_entropy_and_kl():
    p, q = np.array([0.5, 0.25, 0.25]), np.array([0.25, 0.25, 0.5])
    assert I.cross_entropy(p, q) == pytest.approx(1.75)
    assert I.kl(p, q) == pytest.approx(0.25)
    assert I.kl(q, p) == pytest.approx(0.25)          # equal here by symmetry of the example...
    r = np.array([0.8, 0.1, 0.1])
    assert I.kl(p, r) != pytest.approx(I.kl(r, p))    # ...but not in general
    assert I.kl(p, p) == pytest.approx(0.0)
    assert I.cross_entropy(p, q) == pytest.approx(I.entropy(p) + I.kl(p, q))
    assert I.cross_entropy([0.5, 0.5], [1.0, 0.0]) == math.inf
    rng = np.random.default_rng(0)
    for _ in range(50):
        a, b = rng.dirichlet(np.ones(5)), rng.dirichlet(np.ones(5))
        assert I.kl(a, b) >= 0


def test_js():
    assert I.js_divergence([1, 0], [0, 1]) == pytest.approx(1.0)
    p, q = np.array([0.7, 0.3]), np.array([0.2, 0.8])
    assert I.js_divergence(p, q) == pytest.approx(I.js_divergence(q, p))


def test_mutual_information():
    assert I.mutual_information(np.outer([0.3, 0.7], [0.6, 0.4])) == pytest.approx(0.0, abs=1e-12)
    assert I.mutual_information([[0.5, 0.0], [0.0, 0.5]]) == pytest.approx(1.0)
    P = np.array([[0.2, 0.1], [0.05, 0.65]])
    hx, hy, hxy = I.entropy(P.sum(1)), I.entropy(P.sum(0)), I.entropy(P.ravel())
    assert I.mutual_information(P) == pytest.approx(hx + hy - hxy)


def test_perplexity_and_bpb():
    assert I.perplexity([math.log(27)] * 10) == pytest.approx(27.0)
    assert I.perplexity([0.0]) == 1.0
    assert I.bits_per_byte(math.log(2), 100, 100) == pytest.approx(1.0)
    assert I.bits_per_byte(3.0, 250, 1000) == pytest.approx(3.0 * 250 / math.log(2) / 1000)


def test_huffman():
    p = [0.5, 0.25, 0.125, 0.125]
    assert I.huffman_lengths(p) == [1, 2, 3, 3]
    assert I.kraft_sum([1, 2, 3, 3]) == 1.0
    rng = np.random.default_rng(1)
    for _ in range(30):
        q = rng.dirichlet(np.ones(6))
        L = I.huffman_lengths(q)
        avg = float(np.dot(q, L))
        assert I.entropy(q) <= avg < I.entropy(q) + 1      # the source coding theorem for one symbol
        assert I.kraft_sum(L) == pytest.approx(1.0)        # Huffman codes are complete
    assert I.kraft_sum([1, 1, 2]) > 1
