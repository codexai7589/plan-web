import math

import numpy as np
import pytest

import paged_kv as PK

H, D = 2, 4
rng = np.random.default_rng(0)


def tok():
    return rng.standard_normal((H, D)), rng.standard_normal((H, D))


def fill(cache, seq_id, n):
    ks, vs = [], []
    for _ in range(n):
        k, v = tok()
        cache.append(seq_id, k, v)
        ks.append(k)
        vs.append(v)
    return ks, vs


def check(cache, seq_id, ks, vs):
    K, V = cache.gather(seq_id)
    assert K.shape == (len(ks), H, D)
    np.testing.assert_array_equal(K, np.array(ks).reshape(-1, H, D))
    np.testing.assert_array_equal(V, np.array(vs).reshape(-1, H, D))


def test_allocator():
    a = PK.BlockAllocator(3)
    got = [a.allocate() for _ in range(3)]
    assert sorted(got) == [0, 1, 2] and a.n_free == 0
    with pytest.raises(MemoryError):
        a.allocate()
    a.incref(got[0])
    assert a.refcount(got[0]) == 2
    a.decref(got[0])
    assert a.n_free == 0          # still used once
    a.decref(got[0])
    assert a.n_free == 1 and a.refcount(got[0]) == 0
    assert a.allocate() == got[0]  # the freed block is reused


def test_append_across_blocks_and_gather():
    c = PK.PagedKVCache(n_blocks=8, block_size=4, n_heads=H, head_dim=D)
    c.add_sequence("a")
    K, V = c.gather("a")
    assert K.shape == (0, H, D)
    ks, vs = fill(c, "a", 10)
    assert len(c.tables["a"]) == 3 and c.alloc.n_free == 5  # ceil(10 / 4) blocks, never more
    check(c, "a", ks, vs)


def test_interleaved_sequences_and_free():
    c = PK.PagedKVCache(n_blocks=12, block_size=3, n_heads=H, head_dim=D)
    data = {s: ([], []) for s in "xyz"}
    for s in data:
        c.add_sequence(s)
    for step in range(7):                 # the blocks of x, y, z interleave in memory
        for s in data:
            if step < {"x": 7, "y": 5, "z": 2}[s]:
                k, v = tok()
                c.append(s, k, v)
                data[s][0].append(k)
                data[s][1].append(v)
    for s, (ks, vs) in data.items():
        check(c, s, ks, vs)
    assert c.alloc.n_free == 12 - (3 + 2 + 1)
    c.free_sequence("y")
    assert c.alloc.n_free == 12 - 4
    check(c, "x", *data["x"])
    check(c, "z", *data["z"])


def test_fork_shares_blocks_and_copies_on_write():
    c = PK.PagedKVCache(n_blocks=8, block_size=4, n_heads=H, head_dim=D)
    c.add_sequence("parent")
    ks, vs = fill(c, "parent", 6)          # block 1 is full, block 2 holds 2 of 4 tokens
    c.fork("parent", "child")
    assert c.tables["child"] == c.tables["parent"]
    assert all(c.alloc.refcount(b) == 2 for b in c.tables["parent"])
    assert c.alloc.n_free == 6             # nothing copied yet
    ck, cv = fill(c, "child", 1)           # writes into the shared, partly filled block
    assert c.tables["child"][0] == c.tables["parent"][0]  # the full block is still shared
    assert c.tables["child"][1] != c.tables["parent"][1]  # the partly filled one was copied
    assert c.alloc.refcount(c.tables["parent"][0]) == 2
    assert c.alloc.refcount(c.tables["parent"][1]) == 1
    pk, pv = fill(c, "parent", 1)
    check(c, "parent", ks + pk, vs + pv)
    check(c, "child", ks + ck, vs + cv)
    c.free_sequence("parent")
    check(c, "child", ks + ck, vs + cv)


def test_fork_at_a_block_boundary_needs_no_copy():
    c = PK.PagedKVCache(n_blocks=8, block_size=4, n_heads=H, head_dim=D)
    c.add_sequence("p")
    ks, vs = fill(c, "p", 8)
    c.fork("p", "c")
    ck, cv = fill(c, "c", 1)
    assert c.tables["c"][:2] == c.tables["p"]          # both full blocks still shared
    assert all(c.alloc.refcount(b) == 2 for b in c.tables["p"])
    assert c.alloc.n_free == 8 - 3
    check(c, "p", ks, vs)
    check(c, "c", ks + ck, vs + cv)


def test_parallel_sampling_saves_memory():
    # 4 samples continue a 10-token prompt (block_size 4): the prompt's blocks are stored once
    c = PK.PagedKVCache(n_blocks=32, block_size=4, n_heads=H, head_dim=D)
    c.add_sequence("prompt")
    fill(c, "prompt", 10)
    for i in range(4):
        c.fork("prompt", i)
    for i in range(4):
        fill(c, i, 1)
    used = 32 - c.alloc.n_free
    assert used == 3 + 4                   # 3 prompt blocks + one copied tail block per sample (not 5 x 3)


def test_slot_mapping():
    c = PK.PagedKVCache(n_blocks=10, block_size=4, n_heads=H, head_dim=D)
    c.add_sequence("a")
    c.add_sequence("b")
    fill(c, "b", 3)                        # so that a's blocks do not start at 0
    ks, vs = fill(c, "a", 9)
    slots = c.slot_mapping("a")
    assert slots.shape == (9,)
    table = c.tables["a"]
    assert list(slots[:4]) == [table[0] * 4 + i for i in range(4)]
    flat_k = c.k.reshape(-1, H, D)
    np.testing.assert_array_equal(flat_k[slots], np.array(ks))


def dense_attention(q, K, V):
    s = np.einsum("hd,thd->ht", q, K) / math.sqrt(q.shape[1])
    w = np.exp(s - s.max(axis=1, keepdims=True))
    w /= w.sum(axis=1, keepdims=True)
    return np.einsum("ht,thd->hd", w, V)


@pytest.mark.parametrize("n", [1, 3, 4, 5, 17])
def test_paged_attention_matches_dense(n):
    c = PK.PagedKVCache(n_blocks=16, block_size=4, n_heads=H, head_dim=D)
    c.add_sequence("other")
    c.add_sequence("s")
    for _ in range(n):                     # interleave with another sequence so the blocks are scattered
        c.append("other", *tok())
        c.append("s", *tok())
    q = 3 * rng.standard_normal((H, D))    # large scores exercise the running max
    K, V = c.gather("s")
    np.testing.assert_allclose(PK.paged_attention(q, c, "s"), dense_attention(q, K, V), atol=1e-12)


def test_out_of_blocks_then_recover():
    c = PK.PagedKVCache(n_blocks=2, block_size=2, n_heads=H, head_dim=D)
    c.add_sequence("a")
    fill(c, "a", 4)
    c.add_sequence("b")
    with pytest.raises(MemoryError):
        c.append("b", *tok())
    c.free_sequence("a")
    ks, vs = fill(c, "b", 3)
    check(c, "b", ks, vs)
