# M7 W3: a paged KV cache (the idea behind vLLM)

A contiguous KV cache must reserve memory for the longest possible sequence, so most of it sits empty.
PagedAttention stores the cache in fixed-size blocks, the way an OS stores memory in pages:

1. `BlockAllocator`: a free list plus reference counts.
2. `PagedKVCache.append` / `gather`: a block table per sequence. A new block only when the last one is full.
3. `fork` + copy-on-write: parallel samples share their prompt's blocks. A shared block is copied only
   when a sequence writes into it. In the tests, 4 samples of a 10-token prompt use 7 blocks, not 15.
4. `slot_mapping`: the flat index a real kernel uses to write each token.
5. `paged_attention`: attention for one decoding query, reading one block at a time with the online
   softmax from M4 W1, so the sequence is never copied into one contiguous array.

Read the vLLM paper (Kwon et al., SOSP 2023), Sections 3–4.3. Then serve Qwen 0.5B with vLLM and
measure latency and throughput at concurrency 1, 8 and 32.

`pytest -q`. Requirements: `numpy`, `pytest`.
