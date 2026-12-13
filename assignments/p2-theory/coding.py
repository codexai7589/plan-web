"""Phase 2, week 71: information theory (MacKay, lectures 4–8). Source coding: Huffman codes and arithmetic
coding driven by a model (an LM is exactly such a model: its log-loss is the code length). Channel coding: the
binary symmetric channel, its capacity, repetition codes and the Hamming(7,4) code with syndrome decoding.
"""
import heapq
import itertools
from fractions import Fraction

import numpy as np


def huffman_code(probs):
    """A Huffman code for symbols 0..K-1: repeatedly merge the two least probable nodes (heap entries
    (p, counter, symbols) with a running counter to break ties), prefixing '0' to the first popped and '1' to
    the second. Returns {symbol: bitstring}; a single symbol gets '0'."""
    raise NotImplementedError


def expected_length(code, probs):
    """sum_s p_s len(code[s])."""
    raise NotImplementedError


def entropy_bits(probs):
    """H(p) in bits (0 log 0 = 0)."""
    raise NotImplementedError


def arithmetic_encode(symbols, counts_fn):
    """Exact arithmetic coding with Fractions. counts_fn(prev) gives integer counts over the alphabet for the
    next symbol (prev = the previous symbol, None at the start). Narrow [low, low + width) per symbol:
    low += width * cum / total, width *= counts[s] / total (cum = sum(counts[:s])). Then return the shortest
    bitstring m (k bits, k = 1, 2, ...) whose interval [m / 2^k, (m + 1) / 2^k) lies inside [low, low + width),
    m = ceil(low * 2^k)."""
    raise NotImplementedError


def arithmetic_decode(bits, n_symbols, counts_fn):
    """Invert arithmetic_encode: x = int(bits, 2) / 2^len(bits); for each of n_symbols steps find the symbol s
    with cum_s <= (x - low) / width * total < cum_{s+1}, output it and narrow the interval the same way."""
    raise NotImplementedError


def model_code_length(symbols, counts_fn):
    """The ideal code length in bits under the model: -sum log2 (counts[s] / total)."""
    raise NotImplementedError


def binary_entropy(p):
    """H2(p) = -p log2 p - (1-p) log2 (1-p), with H2(0) = H2(1) = 0."""
    raise NotImplementedError


def bsc_capacity(f):
    """Capacity of the binary symmetric channel with flip probability f: 1 - H2(f) bits per use."""
    raise NotImplementedError


def bsc(bits, f, rng):
    """Send bits through a BSC: flip each where rng.random(len(bits)) < f."""
    raise NotImplementedError


def repetition_error(N, f):
    """Probability that majority voting on R_N (N odd) decodes a bit wrongly: sum_{k > N/2} C(N, k) f^k (1-f)^(N-k)."""
    raise NotImplementedError


H74 = np.array([[1, 1, 1, 0, 1, 0, 0],
                [0, 1, 1, 1, 0, 1, 0],
                [1, 0, 1, 1, 0, 0, 1]])


def hamming74_encode(s):
    """MacKay's Hamming(7,4): t = [s1, s2, s3, s4, s1⊕s2⊕s3, s2⊕s3⊕s4, s1⊕s3⊕s4]."""
    raise NotImplementedError


def hamming74_decode(r):
    """Syndrome decoding: z = H74 @ r mod 2; if z != 0, flip the bit whose column of H74 equals z.
    Returns the first four bits."""
    raise NotImplementedError
