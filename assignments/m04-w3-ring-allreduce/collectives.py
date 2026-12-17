"""M4 W3: ring all-reduce and ZeRO memory, simulated in NumPy (no GPUs needed).

p ranks sit on a ring; rank r only ever sends to rank (r + 1) % p. Each rank's vector is split into
p chunks (np.array_split). Ring all-reduce = reduce-scatter (p - 1 steps) + all-gather (p - 1 steps).

Reduce-scatter, step s = 0 .. p-2: every rank r sends chunk (r - s) % p to rank r + 1, which ADDS it
to its own copy of that chunk. Afterwards rank r holds the complete sum of chunk (r + 1) % p.
All-gather, step s = 0 .. p-2: every rank r sends chunk (r + 1 - s) % p (a finished one) to rank r + 1,
which OVERWRITES its copy. Afterwards every rank holds every finished chunk.
"""
import numpy as np


def ring_reduce_scatter(grads):
    """grads: list of p 1-D arrays (rank r's gradient), all the same length. Inputs are not modified.
    -> (chunks, sent): chunks[r] is rank r's list of p chunk arrays after the reduce-scatter
    (chunk (r + 1) % p is complete there), sent[r] = number of elements rank r sent."""
    raise NotImplementedError


def ring_all_gather(chunks):
    """chunks: the output of ring_reduce_scatter (rank r has the finished chunk (r + 1) % p).
    -> (chunks, sent) after the all-gather: every rank has every finished chunk."""
    raise NotImplementedError


def ring_allreduce(grads):
    """-> (results, sent): results[r] is the full summed vector on rank r (equal on every rank);
    sent[r] counts elements over both phases, which should be 2 (p - 1) n / p for length n."""
    raise NotImplementedError


def allreduce_time(n_bytes, p, bandwidth, latency=0.0):
    """Seconds for a ring all-reduce of n_bytes over p ranks: 2 (p - 1) steps, each sending
    n_bytes / p over a link of `bandwidth` bytes/s plus a fixed per-step latency."""
    raise NotImplementedError


def zero_memory_per_gpu(psi, n_gpus, stage, k=12):
    """Bytes per GPU for model states with mixed-precision Adam (ZeRO paper, Figure 1):
    fp16 parameters 2·psi, fp16 gradients 2·psi, optimizer states k·psi (fp32 params + momentum +
    variance: k = 12). stage 0 = plain data parallelism; stage 1 shards the optimizer states (P_os),
    stage 2 also the gradients (P_os+g), stage 3 also the parameters (P_os+g+p)."""
    raise NotImplementedError
