# M3 W2: Llama components

RoPE, RMSNorm, SwiGLU, GQA (repeat_kv), a KV cache, and sampling (temperature / top-k / top-p).
Each test checks the component's *key property* (e.g. RoPE scores depend only on relative position).

RoPE convention used here: rotate consecutive pairs (x[..., 0::2], x[..., 1::2]) with
theta_i = base^(-2i/D), angle = position * theta_i.

`pytest -q`. Requirements: `torch`, `pytest`.
