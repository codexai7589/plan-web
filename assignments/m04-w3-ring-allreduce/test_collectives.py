import numpy as np
import pytest

import collectives as R

rng = np.random.default_rng(0)


@pytest.mark.parametrize("p,n", [(2, 10), (4, 16), (4, 18), (8, 1000), (3, 7)])
def test_allreduce_sums_on_every_rank(p, n):
    grads = [rng.standard_normal(n) for _ in range(p)]
    before = [g.copy() for g in grads]
    results, _ = R.ring_allreduce(grads)
    total = np.sum(grads, axis=0)
    assert len(results) == p
    for r in range(p):
        np.testing.assert_allclose(results[r], total, atol=1e-12)
    for g, b in zip(grads, before):
        np.testing.assert_array_equal(g, b)  # inputs untouched


def test_reduce_scatter_ownership():
    p, n = 4, 12
    grads = [np.full(n, r + 1.0) for r in range(p)]  # sum = 10 everywhere
    chunks, sent = R.ring_reduce_scatter(grads)
    for r in range(p):
        owned = chunks[r][(r + 1) % p]
        np.testing.assert_allclose(owned, 10.0)  # the finished chunk
        # every other chunk on rank r is only a partial sum
        assert all(not np.allclose(chunks[r][i], 10.0) for i in range(p) if i != (r + 1) % p)
    assert sent == [(p - 1) * n // p] * p


def test_bandwidth_optimal_traffic():
    # each rank sends 2 (p - 1) / p of the vector: almost 2n, independent of p
    for p in (2, 4, 8, 16):
        n = 64 * p
        _, sent = R.ring_allreduce([rng.standard_normal(n) for _ in range(p)])
        assert sent == [2 * (p - 1) * n // p] * p


def test_allreduce_time():
    # 1 GB of fp16 gradients over 8 GPUs at 100 GB/s: 2·7·(1 GB / 8) / 100 GB/s = 17.5 ms
    assert np.isclose(R.allreduce_time(1e9, 8, 100e9), 0.0175)
    assert np.isclose(R.allreduce_time(1e9, 8, 100e9, latency=1e-5), 0.0175 + 14e-5)
    assert R.allreduce_time(1e9, 1, 100e9) == 0.0
    # bandwidth term barely grows with p: 2(p-1)/p -> 2
    assert R.allreduce_time(1e9, 64, 100e9) < 1.04 * R.allreduce_time(1e9, 32, 100e9)


def test_zero_memory_matches_the_paper():
    # ZeRO paper, Figure 1: 7.5B parameters, 64 GPUs, mixed-precision Adam (K = 12)
    gb = lambda stage: R.zero_memory_per_gpu(7.5e9, 64, stage) / 1e9
    assert np.isclose(gb(0), 120.0)
    assert np.isclose(gb(1), 31.40625)    # paper: 31.4 GB
    assert np.isclose(gb(2), 16.640625)   # paper: 16.6 GB
    assert np.isclose(gb(3), 1.875)       # paper: 1.9 GB
    # 7B model on 8 GPUs (the paper exercise in the plan)
    assert np.isclose(R.zero_memory_per_gpu(7e9, 8, 3) / 1e9, 14.0)
    with pytest.raises(ValueError):
        R.zero_memory_per_gpu(1e9, 8, 4)
