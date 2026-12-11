# M4 W3: ring all-reduce and ZeRO, simulated

Before you touch `torch.distributed`, simulate what NCCL does when DDP syncs gradients:

1. `ring_reduce_scatter`: p − 1 steps; each rank sends one chunk to its right neighbour, which adds it.
2. `ring_all_gather`: p − 1 more steps that pass the finished chunks around.
3. `ring_allreduce`: both phases, plus a count of what each rank sent. It is 2(p − 1)/p of the vector,
   almost independent of p. That is why the ring is "bandwidth optimal".
4. `allreduce_time`: the cost model (bandwidth + latency terms).
5. `zero_memory_per_gpu`: ZeRO stages 0–3. The tests check the paper's Figure 1 numbers
   (7.5B parameters, 64 GPUs: 120 → 31.4 → 16.6 → 1.9 GB).

Draw the 4-rank ring on paper first and track who holds which partial sum after each step.
Then write DDP by hand on Kaggle's 2×T4 and check that its weights match single-GPU training.

`pytest -q`. Requirements: `numpy`, `pytest`.
