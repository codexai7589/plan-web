import math

import numpy as np
import pytest

import flops as Fl
from online_softmax import online_attention, online_softmax, online_softmax_stats


def test_gpt2_small_params():
    assert Fl.gpt2_param_count(50257, 1024, 768, 12) == 124_439_808
    assert Fl.gpt2_param_count(50257, 1024, 768, 12, tied=False) == 124_439_808 + 50257 * 768


def test_flops_and_time():
    assert Fl.train_flops(7e9, 1e12) == pytest.approx(4.2e22)
    days = Fl.train_days(7e9, 1e12, n_gpus=1024, peak_flops_per_gpu=989e12, mfu=0.4)
    assert days == pytest.approx(4.2e22 / (1024 * 989e12 * 0.4) / 86400)


def test_memory():
    assert Fl.kv_cache_bytes(32, 8, 128, 8192, 4, 2) == 2 * 32 * 8 * 128 * 8192 * 4 * 2
    assert Fl.adam_training_bytes(1e9) == 16e9
    assert Fl.chinchilla_tokens(70e9) == pytest.approx(1.4e12)


@pytest.mark.parametrize("block", [1, 3, 7, 64])
def test_online_softmax(block):
    rng = np.random.default_rng(0)
    x = rng.normal(size=50) * 30
    x[17] = 900.0  # huge value mid-stream forces rescaling
    m, l = online_softmax_stats(x, block)
    assert m == x.max()
    assert np.isclose(l, np.exp(x - x.max()).sum())
    p = online_softmax(x, block)
    ref = np.exp(x - x.max()); ref /= ref.sum()
    assert np.allclose(p, ref)


@pytest.mark.parametrize("block", [1, 4, 16])
def test_online_attention(block):
    rng = np.random.default_rng(1)
    q, K, V = rng.normal(size=8), rng.normal(size=(40, 8)) * 3, rng.normal(size=(40, 5))
    s = K.dot(q) / math.sqrt(8)
    w = np.exp(s - s.max()); w /= w.sum()
    assert np.allclose(online_attention(q, K, V, block), w.dot(V))
