# M4 W1: compute & memory math + online softmax

- `flops.py`: parameter count of a GPT-2-style model (check: GPT-2 small = 124,439,808), 6ND training FLOPs,
  training time from MFU, KV-cache bytes, Adam training memory.
- `online_softmax.py`: softmax and a single-query attention computed in ONE streaming pass over blocks,
  keeping only a running max, a running sum and a running output accumulator. This is FlashAttention's core.

`pytest -q`. Requirements: `numpy`, `pytest`.
