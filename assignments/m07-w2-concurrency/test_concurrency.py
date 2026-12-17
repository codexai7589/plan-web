import asyncio
import random
import threading
import time

import pytest

import concurrency as C


def run(coro):
    return asyncio.run(coro)


def test_bounded_queue_producers_consumers():
    q = C.BoundedBlockingQueue(3)
    got, peak = [], [0]
    lock = threading.Lock()

    def producer(base):
        for i in range(200):
            q.put(base + i)
            with lock:
                peak[0] = max(peak[0], q.size())

    def consumer():
        for _ in range(200):
            x = q.get()
            with lock:
                got.append(x)

    threads = [threading.Thread(target=producer, args=(k * 1000,)) for k in range(3)]
    threads += [threading.Thread(target=consumer) for _ in range(3)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=10)
    assert not any(t.is_alive() for t in threads), "deadlock"
    assert sorted(got) == sorted(k * 1000 + i for k in range(3) for i in range(200))
    assert peak[0] <= 3 and q.size() == 0


def test_bounded_queue_blocks_when_full():
    q = C.BoundedBlockingQueue(1)
    q.put("a")
    done = threading.Event()
    t = threading.Thread(target=lambda: (q.put("b"), done.set()))
    t.start()
    time.sleep(0.1)
    assert not done.is_set()                            # still waiting for space
    assert q.get() == "a"
    t.join(timeout=2)
    assert done.is_set() and q.get() == "b"


def test_parallel_map_order_concurrency_and_errors():
    def slow(x):
        time.sleep(0.1)
        return x * x
    t0 = time.perf_counter()
    assert C.parallel_map(slow, range(8), max_workers=8) == [x * x for x in range(8)]
    assert time.perf_counter() - t0 < 0.5               # ran in parallel, not 0.8 s
    def boom(x):
        if x == 3:
            raise KeyError("bad item")
        return x
    with pytest.raises(KeyError):
        C.parallel_map(boom, range(6), max_workers=3)


def test_transfers_conserve_money_without_deadlock():
    a, b = C.Account(1, 1000), C.Account(2, 1000)
    def worker(src, dst):
        for _ in range(2000):
            C.transfer(src, dst, 1)
    ts = [threading.Thread(target=worker, args=(a, b)) for _ in range(4)]
    ts += [threading.Thread(target=worker, args=(b, a)) for _ in range(4)]
    for t in ts:
        t.start()
    for t in ts:
        t.join(timeout=20)
    assert not any(t.is_alive() for t in ts), "deadlock: acquire locks in a global order"
    assert a.balance + b.balance == 2000 and a.balance >= 0 and b.balance >= 0
    assert C.transfer(a, b, 10 ** 9) is False and a.balance + b.balance == 2000


def make_site():
    # a.com/0 .. a.com/29 link to i+1 and 2i; plus links to another host and one broken page
    links = {f"http://a.com/{i}": [f"http://a.com/{i + 1}", f"http://a.com/{2 * i}", "http://evil.com/x"] for i in range(30)}
    links["http://a.com/29"] = ["http://a.com/0"]
    state = {"inflight": 0, "peak": 0, "calls": []}

    async def fetch(url):
        state["calls"].append(url)
        state["inflight"] += 1
        state["peak"] = max(state["peak"], state["inflight"])
        try:
            await asyncio.sleep(0.01)
            if url == "http://a.com/7":
                raise ConnectionError("broken page")
            return links.get(url, [])
        finally:
            state["inflight"] -= 1
    return fetch, state


def test_crawl_bounded_dedup_same_host():
    fetch, st = make_site()
    ok = run(C.crawl("http://a.com/0", fetch, max_concurrency=4))
    assert "http://a.com/7" not in ok and "http://a.com/8" in ok   # 8 is still reachable via 4 -> 8
    assert all(u.startswith("http://a.com/") for u in st["calls"])
    assert len(st["calls"]) == len(set(st["calls"]))               # each URL fetched once
    assert ok == {u for u in set(st["calls"]) if u != "http://a.com/7"}
    assert 1 < st["peak"] <= 4                                     # concurrent, but bounded


def test_crawl_respects_max_pages():
    fetch, st = make_site()
    run(C.crawl("http://a.com/0", fetch, max_concurrency=8, max_pages=10))
    assert len(st["calls"]) <= 10


def test_gather_with_timeout():
    async def job(x, delay, fail=False):
        await asyncio.sleep(delay)
        if fail:
            raise ValueError
        return x
    t0 = time.perf_counter()
    out = run(C.gather_with_timeout([job(1, 0.01), job(2, 5.0), job(3, 0.02, fail=True), job(4, 0.05)], timeout=0.3))
    assert out == [1, None, None, 4]
    assert time.perf_counter() - t0 < 1.0                          # the slow job was cancelled


def test_samples_to_trace():
    samples = [
        (0, ["main"]),
        (1, ["main", "load"]),
        (2, ["main", "load", "read"]),
        (3, ["main", "train"]),
        (4, ["main", "train", "train"]),          # recursion: a new frame at depth 2
        (5, ["main"]),
    ]
    assert C.samples_to_trace(samples) == [
        ("start", "main", 0),
        ("start", "load", 1),
        ("start", "read", 2),
        ("end", "read", 3), ("end", "load", 3), ("start", "train", 3),
        ("start", "train", 4),
        ("end", "train", 5), ("end", "train", 5),
        ("end", "main", 5),
    ]
    assert C.samples_to_trace([]) == []
    ev = C.samples_to_trace([(0, ["a", "b"]), (1, ["a", "c"]), (2, ["d"])])
    assert ev == [("start", "a", 0), ("start", "b", 0), ("end", "b", 1), ("start", "c", 1),
                  ("end", "c", 2), ("end", "a", 2), ("start", "d", 2), ("end", "d", 2)]
