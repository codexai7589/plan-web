"""M7 W3: speculative decoding (Leviathan et al. 2023; Chen et al. 2023), in NumPy.

p_fn(seq) and q_fn(seq) return the next-token distribution (a length-V array that sums to 1) of the target
model and of the cheap draft model, given the tokens so far (a list of ints). rng is a np.random.Generator.
"""
import numpy as np


def acceptance_rate(p, q):
    """Probability that one draft token x ~ q is accepted: α = Σ_x min(p(x), q(x))."""
    raise NotImplementedError


def residual(p, q):
    """The distribution to resample from after a rejection: max(0, p - q), normalized.
    (If p == q nothing is ever rejected; return p.)"""
    raise NotImplementedError


def speculative_step(p_fn, q_fn, prefix, k, rng):
    """One round: draft k tokens from q, score the k + 1 positions with p (one batched forward pass of the
    target in a real system), accept draft token x with probability min(1, p(x) / q(x)); at the first
    rejection append a token sampled from the residual and stop; if all k are accepted append one bonus
    token sampled from p. -> the list of new tokens (1 to k + 1 of them).
    Their distribution is exactly that of sampling the same tokens one at a time from p."""
    raise NotImplementedError


def generate(p_fn, q_fn, prefix, n_tokens, k, rng):
    """Repeat speculative_step until n_tokens new tokens exist. -> (the first n_tokens new tokens, rounds used)."""
    raise NotImplementedError


def speculative_greedy(p_fn, q_fn, prefix, n_tokens, k):
    """Greedy version: draft k tokens with argmax q, keep them while they equal argmax p, and at the first
    mismatch (or after all k) append argmax p. -> (n_tokens new tokens, target passes used).
    The tokens must equal plain greedy decoding with p."""
    raise NotImplementedError


def expected_tokens_per_step(alpha, k):
    """Expected new tokens per round when each draft token is accepted independently with probability
    alpha: (1 - alpha^(k+1)) / (1 - alpha), and k + 1 when alpha == 1."""
    raise NotImplementedError
