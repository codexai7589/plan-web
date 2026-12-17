# M7 W4 applied track: LLM serving engineering

Most "practical coding" rounds, and half the boxes in an LLM system design, are this plumbing.
The kit uses only the standard library, and every time-dependent part takes a fake clock:

1. `LRUCache`: O(1), thread-safe, with a TTL. The common bug is a cache that never evicts when a *new*
   key arrives; the tests catch it.
2. `SemanticCache`: a hit when a query *means* the same as a cached one (cosine ≥ threshold). Know the
   risk: a false hit is a wrong answer that looks right.
3. `TokenBucket`: per-user and per-tenant rate limits (requests or tokens per second).
4. `backoff_delays` + `retry`: exponential backoff with full jitter. Retry timeouts and 5xx errors, never 4xx.
5. `bounded_gather`: fan out 1,000 LLM calls without opening 1,000 connections.
6. `simulate_batching`: why continuous batching beats static batching. Work the hand example on paper
   before you code it.
7. `SSEParser` + `collect_stream`: parse a token stream that arrives in arbitrary chunks.
8. `cascade` + `pick_threshold`: a FrugalGPT-style model cascade. Calibrate the escalation threshold on a
   validation set to hit a target accuracy at the lowest cost.

Then ship a real service. Put your GPT (or Qwen-0.5B) behind FastAPI with Pydantic request models,
SSE streaming, the LRU cache and the token bucket, and package it with Docker. Load-test it at 1, 8 and
32 concurrent users. Report p50/p99 time-to-first-token, tokens/s and cost per 1M tokens. Write one
paragraph on prefill/decode disaggregation: when it pays off, and why it needs a fast KV transfer path.

Read alongside: Chen et al. 2023 (FrugalGPT), Yu et al. 2022 (Orca, continuous batching), Zhong et al.
2024 (DistServe), the AWS Architecture Blog post on exponential backoff and jitter, and the WHATWG
spec section on server-sent events.

`pytest -q`. Requirements: `pytest` (standard library only).
