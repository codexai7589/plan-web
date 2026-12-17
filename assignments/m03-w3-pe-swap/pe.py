"""M3 W3: positional encodings, side by side (PyTorch).

One tiny GPT, five ways to tell it where each token is:
  none        no position signal at all (the causal mask alone leaks a little order)
  learned     a trainable (max_T, dim) table added to the token embeddings (GPT-2)
  sinusoidal  a fixed sin/cos table added to the token embeddings (Vaswani et al. 2017)
  rope        rotate q and k by position-dependent angles inside attention (Su et al. 2021; Llama)
  alibi       add -slope * distance to the attention scores (Press et al. 2021; BLOOM, MPT)
plus two ways to stretch RoPE past its training length without retraining: position interpolation
(Chen et al. 2023) and the NTK-aware base.

Shapes: x (B, T, C); q, k, v (B, H, T, D) with D = C // H.
Fill in every function that raises NotImplementedError, in file order; `pytest -q` checks each one.
Then run `python train_compare.py` for the shoot-out.
"""
import math

import torch
import torch.nn as nn
import torch.nn.functional as F

POS = ("none", "learned", "sinusoidal", "rope", "alibi")


# ------------------------------------------------------------------ 1. absolute: added to the embeddings
def sinusoidal_table(T, dim, base=10000.0, offset=0):
    """(T, dim) fixed table for positions offset .. offset+T-1:
    PE[p, 2i] = sin(p * w_i), PE[p, 2i+1] = cos(p * w_i), with w_i = base ** (-2i / dim).
    It has no parameters, so it is defined for any length."""
    raise NotImplementedError


class LearnedPE(nn.Module):
    """GPT-2 style: one trainable vector per position, for positions 0 .. max_T-1 only."""

    def __init__(self, max_T, dim):
        super().__init__()
        self.max_T = max_T
        self.emb = nn.Embedding(max_T, dim)
        nn.init.normal_(self.emb.weight, std=0.02)

    def forward(self, T, offset=0):
        """-> (T, dim) for positions offset .. offset+T-1. Raise ValueError if a position is >= max_T:
        a learned table has nothing to say about positions it never saw."""
        raise NotImplementedError


# ------------------------------------------------------------------ 2. RoPE: rotate q and k
def rope_cache(head_dim, max_T, base=10000.0, scale=1.0):
    """-> (cos, sin), each (max_T, head_dim // 2). Pair i turns at frequency theta_i = base ** (-2i / head_dim);
    position p turns it by the angle (p / scale) * theta_i. scale > 1 is position interpolation."""
    raise NotImplementedError


def apply_rope(x, cos, sin, offset=0):
    """x (B, H, T, D). Rotate each pair (x[..., 2i], x[..., 2i+1]) by its angle at positions
    offset .. offset+T-1: (a, b) -> (a cos - b sin, a sin + b cos). Keep the interleaved layout."""
    raise NotImplementedError


def ntk_base(base, head_dim, scale):
    """NTK-aware RoPE scaling: the new base that keeps the fastest pair (i = 0) unchanged and makes the
    slowest pair (i = head_dim/2 - 1) turn `scale` times slower: base * scale ** (head_dim / (head_dim - 2))."""
    raise NotImplementedError


# ------------------------------------------------------------------ 3. ALiBi: a distance penalty on the scores
def alibi_slopes(n_head):
    """-> float32 (n_head,). For n_head a power of two: 2 ** (-8 h / n_head), h = 1 .. n_head
    (8 heads -> 1/2, 1/4, ..., 1/256). Otherwise (the paper's rule): the slopes for m, the largest power of
    two below n_head, then every other slope of 2m (1st, 3rd, ...) until there are n_head."""
    raise NotImplementedError


def alibi_bias(n_head, T):
    """(n_head, T, T) additive bias: -slope_h * (i - j) for key j <= query i, -inf for j > i (causal)."""
    raise NotImplementedError


# ------------------------------------------------------------------ 4. the model
class Attention(nn.Module):
    def __init__(self, dim, n_head, pos):
        super().__init__()
        assert dim % n_head == 0
        self.n_head, self.hd, self.pos = n_head, dim // n_head, pos
        self.qkv = nn.Linear(dim, 3 * dim, bias=False)
        self.proj = nn.Linear(dim, dim, bias=False)

    def forward(self, x, rope=None, alibi=None):
        """x (B, T, C) -> (B, T, C). rope: (cos, sin) when pos == "rope"; alibi: (H, T, T) when pos == "alibi".
        Split into heads; for rope rotate q and k (not v); for alibi pass the bias as attn_mask to
        F.scaled_dot_product_attention; every other variant uses is_causal=True."""
        raise NotImplementedError


class Block(nn.Module):
    def __init__(self, dim, n_head, pos):
        super().__init__()
        self.ln1, self.ln2 = nn.LayerNorm(dim), nn.LayerNorm(dim)
        self.attn = Attention(dim, n_head, pos)
        self.mlp = nn.Sequential(nn.Linear(dim, 4 * dim), nn.GELU(), nn.Linear(4 * dim, dim))

    def forward(self, x, rope=None, alibi=None):
        x = x + self.attn(self.ln1(x), rope, alibi)
        return x + self.mlp(self.ln2(x))


class TinyGPT(nn.Module):
    def __init__(self, vocab, dim=128, n_head=4, n_layer=4, max_T=256, pos="rope", rope_base=10000.0, rope_scale=1.0):
        super().__init__()
        assert pos in POS, pos
        self.pos, self.dim, self.n_head, self.max_T = pos, dim, n_head, max_T
        self.rope_base, self.rope_scale = rope_base, rope_scale
        self.tok = nn.Embedding(vocab, dim)
        self.wpe = LearnedPE(max_T, dim) if pos == "learned" else None
        self.blocks = nn.ModuleList(Block(dim, n_head, pos) for _ in range(n_layer))
        self.ln_f = nn.LayerNorm(dim)
        self.head = nn.Linear(dim, vocab, bias=False)

    def set_rope(self, base=None, scale=None):
        """Context extension without retraining: change the RoPE base (NTK) or scale (interpolation)."""
        if base is not None:
            self.rope_base = base
        if scale is not None:
            self.rope_scale = scale

    def forward(self, idx):
        """idx (B, T) -> logits (B, T, vocab). Add the learned or sinusoidal table to the token embeddings;
        or build the RoPE cache (head_dim = dim // n_head, length T, self.rope_base, self.rope_scale) or the
        ALiBi bias for length T, and pass it to every block. Every variant except learned must run for
        T > max_T."""
        raise NotImplementedError
