# M3 W1: byte-level BPE + causal multi-head attention

- `bpe.py`: train merges on bytes, encode, decode. Round-trips any unicode string.
- `attention.py`: scaled dot-product attention and a `CausalSelfAttention` module with a fused
  `c_attn` (C -> 3C) and `c_proj` (C -> C), GPT-2 style. Must match
  `F.scaled_dot_product_attention(..., is_causal=True)`.

Draw the shapes first: (B,T,C) -> qkv (B,T,3C) -> q,k,v (B,H,T,D) -> scores (B,H,T,T) -> (B,H,T,D) -> (B,T,C).

`pytest -q`. Requirements: `torch`, `pytest` (optional: `tiktoken` to compare token counts).
