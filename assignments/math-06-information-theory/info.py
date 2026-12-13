"""Math kit 6: information theory for language models. Entropy, cross-entropy, KL, mutual information,
perplexity, bits per byte, and Huffman codes (why a better model is a better compressor).

Weeks 8 and 24. Logs: base 2 gives bits, base e gives nats. A language model's loss is in nats.
"""
import heapq
import math

import numpy as np


def entropy(p, base=2):
    """H(p) = -sum p log p over the entries with p > 0 (0 log 0 = 0)."""
    raise NotImplementedError


def cross_entropy(p, q, base=2):
    """H(p, q) = -sum p log q over entries with p > 0. Infinite if q = 0 where p > 0."""
    raise NotImplementedError


def kl(p, q, base=2):
    """KL(p || q) = sum p log(p / q) over p > 0 = H(p, q) - H(p). Always >= 0, and not symmetric."""
    raise NotImplementedError


def js_divergence(p, q, base=2):
    """Jensen-Shannon: ½ KL(p || m) + ½ KL(q || m) with m = (p + q) / 2. Symmetric, at most 1 bit."""
    raise NotImplementedError


def mutual_information(joint, base=2):
    """I(X; Y) from a joint probability table P[x, y]: sum P log(P / (P_x P_y)) over P > 0
    (= H(X) + H(Y) - H(X, Y))."""
    raise NotImplementedError


def perplexity(nll_nats):
    """Perplexity = exp(mean negative log-likelihood per token, in nats)."""
    raise NotImplementedError


def bits_per_byte(loss_nats_per_token, n_tokens, n_bytes):
    """Convert a mean per-token loss (nats) into bits per byte of raw text:
    total nats = loss * n_tokens; bits = nats / ln 2; divide by n_bytes. Comparable across tokenizers."""
    raise NotImplementedError


def huffman_lengths(p):
    """Code lengths of a binary Huffman code for probabilities p (all > 0, at least 2 symbols): repeatedly
    merge the two least probable nodes (heapq, ties broken by insertion order); every merge adds one bit to
    each symbol inside the two merged nodes. Returns a list of ints aligned with p."""
    raise NotImplementedError


def kraft_sum(lengths):
    """sum 2^(-l). A prefix code exists with these lengths iff the sum is <= 1."""
    raise NotImplementedError
