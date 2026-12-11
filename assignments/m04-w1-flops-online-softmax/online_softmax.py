"""M4 W1: online (streaming) softmax. Process x in blocks; never hold all exp(x) at once."""
import numpy as np


def online_softmax_stats(x, block_size):
    """Single pass over blocks of x (N,). -> (m, l): global max and sum(exp(x - m)), computed with
    the running-rescale trick (when the max grows, rescale the running sum by exp(m_old - m_new))."""
    raise NotImplementedError


def online_softmax(x, block_size):
    """Use online_softmax_stats, then normalize. -> (N,)."""
    raise NotImplementedError


def online_attention(q, K, V, block_size):
    """One query q (D,), keys K (T, D), values V (T, Dv). softmax(K q / sqrt(D)) @ V computed in ONE
    pass over key/value blocks with running max m, running denominator l and running output acc (Dv,).
    -> (Dv,)."""
    raise NotImplementedError
