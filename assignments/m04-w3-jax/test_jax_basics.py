import numpy as np
import pytest

jax = pytest.importorskip("jax")
import jax.numpy as jnp  # noqa: E402
from jax.sharding import PartitionSpec as P  # noqa: E402

import jax_basics as J  # noqa: E402


def data(n=64, d=4, seed=0):
    r = np.random.default_rng(seed)
    x = r.normal(size=(n, d)).astype(np.float32)
    w = np.arange(1, d + 1, dtype=np.float32)
    y = (x @ w + 0.5 + 0.01 * r.normal(size=n)).astype(np.float32)
    params = {"w": jnp.zeros(d), "b": jnp.array(0.0)}
    return params, jnp.asarray(x), jnp.asarray(y)


def test_loss_and_grads_match_the_formula():
    params, x, y = data()
    params = {"w": jnp.ones(4), "b": jnp.array(0.2)}
    loss, g = J.loss_and_grads(params, x, y)
    r = np.asarray(x @ params["w"] + params["b"] - y)
    assert float(loss) == pytest.approx(np.mean(r ** 2), rel=1e-5)
    np.testing.assert_allclose(g["w"], 2 * np.asarray(x).T @ r / len(r), rtol=1e-4, atol=1e-5)
    np.testing.assert_allclose(g["b"], 2 * r.mean(), rtol=1e-4, atol=1e-5)
    assert set(g) == {"w", "b"}


def test_per_example_grads_average_to_batch_grad():
    params, x, y = data(n=16)
    pe = J.per_example_grads(params, x, y)
    assert pe["w"].shape == (16, 4) and pe["b"].shape == (16,)
    _, g = J.loss_and_grads(params, x, y)
    np.testing.assert_allclose(pe["w"].mean(0), g["w"], rtol=1e-5, atol=1e-5)
    np.testing.assert_allclose(pe["b"].mean(0), g["b"], rtol=1e-5, atol=1e-5)


def test_sgd_update_on_nested_pytree():
    p = {"layer": {"w": jnp.ones(3), "b": jnp.zeros(())}, "scale": jnp.array(2.0)}
    g = {"layer": {"w": jnp.full(3, 2.0), "b": jnp.array(1.0)}, "scale": jnp.array(-1.0)}
    out = J.sgd_update(p, g, 0.5)
    np.testing.assert_allclose(out["layer"]["w"], [0.0, 0.0, 0.0])
    assert float(out["layer"]["b"]) == -0.5 and float(out["scale"]) == 2.5


def test_train_step_is_jitted_and_learns():
    params, x, y = data()
    step = J.make_train_step(0.1)
    assert hasattr(step, "lower")                       # a jax.jit-compiled function
    losses = []
    for _ in range(200):
        params, loss = step(params, x, y)
        losses.append(float(loss))
    assert losses[-1] < 1e-3 < losses[0]
    np.testing.assert_allclose(params["w"], [1, 2, 3, 4], atol=0.02)


def test_dropout_uses_explicit_keys():
    key = jax.random.PRNGKey(0)
    x = jnp.ones((100_000,))
    a, b = J.dropout(key, x, 0.3), J.dropout(key, x, 0.3)
    np.testing.assert_array_equal(a, b)                 # same key, same mask
    k1, k2 = J.split_keys(key, 2)
    assert not np.array_equal(J.dropout(k1, x, 0.3), J.dropout(k2, x, 0.3))
    assert float((a == 0).mean()) == pytest.approx(0.3, abs=0.01)
    assert float(a.mean()) == pytest.approx(1.0, abs=0.01)   # inverted scaling keeps the mean
    assert len(J.split_keys(key, 5)) == 5


def test_attention_matches_numpy():
    r = np.random.default_rng(1)
    q, k, v = (r.normal(size=(6, 8)).astype(np.float32) for _ in range(3))
    s = q @ k.T / np.sqrt(8)
    s = np.where(np.tril(np.ones((6, 6))) > 0, s, -np.inf)
    w = np.exp(s - s.max(1, keepdims=True))
    ref = (w / w.sum(1, keepdims=True)) @ v
    np.testing.assert_allclose(J.attention(q, k, v, causal=True), ref, rtol=1e-5, atol=1e-5)
    assert J.attention(q, k, v).shape == (6, 8)


def test_scan_cumsum_and_rnn():
    xs = jnp.arange(1.0, 6.0)
    np.testing.assert_allclose(J.scan_cumsum(xs), [1, 3, 6, 10, 15])
    np.testing.assert_allclose(jax.jit(J.scan_cumsum)(xs), [1, 3, 6, 10, 15])
    r = np.random.default_rng(2)
    p = {"Wx": r.normal(size=(3, 5)) * 0.5, "Wh": r.normal(size=(5, 5)) * 0.5, "b": r.normal(size=5) * 0.1}
    xs = r.normal(size=(7, 3))
    h, ref = np.zeros(5), []
    for t in range(7):
        h = np.tanh(xs[t] @ p["Wx"] + h @ p["Wh"] + p["b"])
        ref.append(h)
    np.testing.assert_allclose(J.rnn_forward({k: jnp.asarray(v) for k, v in p.items()}, jnp.asarray(xs), jnp.zeros(5)),
                               np.array(ref), rtol=1e-4, atol=1e-5)


def test_sharding_places_one_slice_per_device():
    assert len(jax.devices()) >= 8, "conftest.py sets 8 simulated CPU devices"
    mesh = J.make_mesh(8)
    assert mesh.axis_names == ("data",) and mesh.devices.size == 8
    params, x, y = data(n=64)
    xs = J.shard_batch(x, mesh)
    assert xs.sharding.spec == P("data")
    assert len(xs.addressable_shards) == 8
    assert all(s.data.shape == (8, 4) for s in xs.addressable_shards)
    pr = J.replicate(params, mesh)
    assert all(s.data.shape == (4,) for s in pr["w"].addressable_shards)   # full copy everywhere


def test_jit_on_sharded_inputs_equals_single_device():
    mesh = J.make_mesh(8)
    params, x, y = data(n=64)
    step = J.make_train_step(0.1)
    p1, l1 = step(params, x, y)
    p8, l8 = step(J.replicate(params, mesh), J.shard_batch(x, mesh), J.shard_batch(y, mesh))
    assert float(l8) == pytest.approx(float(l1), rel=1e-5)
    np.testing.assert_allclose(p8["w"], p1["w"], rtol=1e-5, atol=1e-6)


def test_dp_grads_with_explicit_pmean():
    mesh = J.make_mesh(8)
    params, x, y = data(n=64)
    params = {"w": jnp.ones(4), "b": jnp.array(0.3)}
    g8 = J.dp_grads(params, J.shard_batch(x, mesh), J.shard_batch(y, mesh), mesh)
    _, g1 = J.loss_and_grads(params, x, y)
    np.testing.assert_allclose(g8["w"], g1["w"], rtol=1e-5, atol=1e-5)
    np.testing.assert_allclose(g8["b"], g1["b"], rtol=1e-5, atol=1e-5)
