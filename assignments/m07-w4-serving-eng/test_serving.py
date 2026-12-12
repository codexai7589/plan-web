import asyncio
import json
import random
import threading

import pytest

import serving as S


class FakeClock:
    def __init__(self):
        self.t = 0.0

    def __call__(self):
        return self.t


# ------------------------------------------------------------------ caching
def test_lru_evicts_least_recently_used():
    c = S.LRUCache(2)
    c.put("a", 1)
    c.put("b", 2)
    assert c.get("a") == 1            # a is now the most recent
    c.put("c", 3)                     # evicts b
    assert c.get("b") is None and c.get("a") == 1 and c.get("c") == 3 and len(c) == 2


def test_lru_never_grows_past_capacity_and_updates_in_place():
    c = S.LRUCache(2)
    for i in range(10):
        c.put(i, i)
        assert len(c) <= 2
    c.put(9, "nine")                  # update an existing key: no eviction
    assert len(c) == 2 and c.get(8) == 8 and c.get(9) == "nine"
    z = S.LRUCache(0)
    z.put("a", 1)
    assert len(z) == 0 and z.get("a", "miss") == "miss"


def test_lru_ttl_and_counters():
    clock = FakeClock()
    c = S.LRUCache(10, ttl=10, clock=clock)
    c.put("a", 1)
    clock.t = 9.0
    assert c.get("a") == 1
    c.put("a", 2)                     # restarts the TTL: now expires at 19
    clock.t = 18.5
    assert c.get("a") == 2
    clock.t = 19.0
    assert c.get("a") is None and len(c) == 0   # expired (now >= expires_at) and removed
    assert (c.hits, c.misses) == (2, 1)


def test_lru_is_thread_safe():
    c = S.LRUCache(50)

    def work(seed):
        rng = random.Random(seed)
        for _ in range(2000):
            k = rng.randint(0, 200)
            c.put(k, k) if rng.random() < 0.5 else c.get(k)
    threads = [threading.Thread(target=work, args=(i,)) for i in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert len(c) <= 50


def test_semantic_cache():
    vecs = {"how do i reset my password": [1.0, 0.0, 0.0], "reset password how": [0.95, 0.31, 0.0],
            "what is the refund policy": [0.0, 1.0, 0.0], "unrelated": [0.0, 0.0, 1.0]}
    sc = S.SemanticCache(lambda q: vecs[q], threshold=0.9)
    assert sc.get("unrelated") == (None, 0.0)
    sc.put("how do i reset my password", "Settings → Security → Reset.")
    sc.put("what is the refund policy", "30 days.")
    ans, sim = sc.get("reset password how")
    assert ans == "Settings → Security → Reset." and 0.9 < sim < 1.0
    assert sc.get("unrelated")[0] is None


# ------------------------------------------------------------------ rate limit + retries
def test_token_bucket():
    clock = FakeClock()
    tb = S.TokenBucket(rate=2, capacity=4, clock=clock)
    assert [tb.allow() for _ in range(5)] == [True] * 4 + [False]
    clock.t = 0.5                                   # +1 token
    assert tb.allow() and not tb.allow()
    clock.t = 100.0                                 # refill is capped at capacity
    assert sum(tb.allow() for _ in range(10)) == 4
    clock.t = 101.0                                 # 2 tokens: a cost-3 request is refused and spends nothing
    assert not tb.allow(3) and tb.allow(2)
    assert not S.TokenBucket(1, 4, clock=clock).allow(5)


def test_backoff_delays_full_jitter():
    d = S.backoff_delays(6, base=0.5, cap=4.0, rng=random.Random(1))
    assert len(d) == 6 and all(0 <= x <= min(4.0, 0.5 * 2 ** i) for i, x in enumerate(d))
    assert d == S.backoff_delays(6, base=0.5, cap=4.0, rng=random.Random(1))
    many = [S.backoff_delays(4, base=0.5, cap=4.0, rng=random.Random(s))[3] for s in range(3000)]
    assert abs(sum(many) / len(many) - 2.0) < 0.1  # uniform on [0, 4]: mean 2


def test_retry():
    calls, slept = [], []

    def flaky():
        calls.append(1)
        if len(calls) < 3:
            raise TimeoutError("slow")
        return "ok"
    assert S.retry(flaky, retries=3, sleep=slept.append, delays=[0.1, 0.2, 0.4]) == "ok"
    assert len(calls) == 3 and slept == [0.1, 0.2]

    def bad_request():
        calls.append(1)
        raise ValueError("400: bad request")
    calls.clear()
    with pytest.raises(ValueError):
        S.retry(bad_request, retries=3, sleep=slept.append)
    assert len(calls) == 1                          # not retryable: no retry

    def down():
        calls.append(1)
        raise ConnectionError("503")
    calls.clear()
    with pytest.raises(ConnectionError):
        S.retry(down, retries=2, sleep=lambda s: None)
    assert len(calls) == 3


def test_bounded_gather_limits_concurrency_and_keeps_order():
    state = {"now": 0, "peak": 0}

    def job(i):
        async def run():
            state["now"] += 1
            state["peak"] = max(state["peak"], state["now"])
            await asyncio.sleep(0.01 * (i % 3))
            state["now"] -= 1
            if i == 4:
                raise RuntimeError("job 4 failed")
            return i * i
        return run
    out = asyncio.run(S.bounded_gather([job(i) for i in range(10)], limit=3))
    assert state["peak"] == 3
    assert isinstance(out[4], RuntimeError)
    assert [x for i, x in enumerate(out) if i != 4] == [i * i for i in range(10) if i != 4]


# ------------------------------------------------------------------ batching
def test_continuous_vs_static_batching_hand_example():
    reqs = [(0, 3), (0, 1), (0, 2), (1, 1)]
    assert S.simulate_batching(reqs, 2, continuous=True) == [3, 1, 3, 4]
    assert S.simulate_batching(reqs, 2, continuous=False) == [3, 1, 5, 4]


def test_batching_properties():
    rng = random.Random(0)
    reqs = [(rng.randint(0, 30), rng.randint(1, 20)) for _ in range(60)]
    cont, stat = S.simulate_batching(reqs, 8, True), S.simulate_batching(reqs, 8, False)
    lat = lambda fin: sum(f - a for f, (a, _) in zip(fin, reqs)) / len(reqs)
    assert lat(cont) < lat(stat)                                   # continuous batching wins
    assert all(f >= a + n for f, (a, n) in zip(cont, reqs))        # nobody finishes faster than 1 token/step
    assert S.simulate_batching([(5, 2)], 4) == [7]                 # idle steps before the first arrival
    one = S.simulate_batching(reqs, 1, True)
    assert one == S.simulate_batching(reqs, 1, False)             # batch of 1: the same thing


# ------------------------------------------------------------------ streaming
STREAM = (": keep-alive\n\n"
          "event: delta\ndata: {\"delta\": \"Hel\"}\n\n"
          "data: {\"delta\": \"lo, \"}\r\n\r\n"
          "data: line one\ndata: line two\nid: 7\n\n"
          "data: {\"delta\": \"world\"}\n\n"
          "data: [DONE]\n\n")


def test_sse_parser_events():
    p = S.SSEParser()
    evs = p.feed(STREAM)
    assert evs[0] == {"event": "delta", "data": "{\"delta\": \"Hel\"}"}
    assert evs[1] == {"event": "message", "data": "{\"delta\": \"lo, \"}"}
    assert evs[2] == {"event": "message", "data": "line one\nline two"}
    assert len(evs) == 5 and evs[-1]["data"] == "[DONE]"


def test_sse_parser_handles_any_chunk_boundary():
    for cut in range(1, len(STREAM)):
        p = S.SSEParser()
        evs = p.feed(STREAM[:cut]) + p.feed(STREAM[cut:])
        assert len(evs) == 5 and evs[2]["data"] == "line one\nline two"


def test_collect_stream_joins_deltas():
    clean = "".join(f"data: {json.dumps({'delta': t})}\n\n" for t in ["Hel", "lo, ", "world"]) + "data: [DONE]\n\ndata: {\"delta\": \"late\"}\n\n"
    chunks = [clean[i:i + 7] for i in range(0, len(clean), 7)]
    assert S.collect_stream(chunks) == "Hello, world"


# ------------------------------------------------------------------ cascade
def test_cascade_escalates_only_when_unsure():
    small = ("small", 1.0, lambda q: ("4", 0.97) if q == "2+2" else ("?", 0.2))
    big = ("big", 10.0, lambda q: ("Paris", 0.6))
    assert S.cascade("2+2", [small, big], 0.9) == {"answer": "4", "model": "small", "cost": 1.0}
    assert S.cascade("capital of France", [small, big], 0.9) == {"answer": "Paris", "model": "big", "cost": 11.0}


def test_pick_threshold():
    conf, ok = [0.9, 0.8, 0.6, 0.3], [1, 1, 0, 0]
    assert S.pick_threshold(conf, ok, big_acc=1.0, target_acc=1.0) == 0.8
    assert S.pick_threshold(conf, ok, big_acc=1.0, target_acc=0.75) == 0.6
    assert S.pick_threshold(conf, ok, big_acc=1.0, target_acc=0.5) == 0.3
    assert S.pick_threshold(conf, ok, big_acc=0.9, target_acc=0.99) is None
