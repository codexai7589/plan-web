"""M3 W1: attention from scratch (PyTorch, but no F.scaled_dot_product_attention inside)."""
import math

import torch
import torch.nn as nn


def scaled_dot_product_attention(q, k, v, causal=True):
    """q, k, v: (B, H, T, D) -> (B, H, T, D). softmax(q k^T / sqrt(D) + mask) v."""
    raise NotImplementedError


class CausalSelfAttention(nn.Module):
    def __init__(self, n_embd, n_head):
        super().__init__()
        assert n_embd % n_head == 0
        self.n_head = n_head
        self.c_attn = nn.Linear(n_embd, 3 * n_embd)  # q, k, v in this order along the last dim
        self.c_proj = nn.Linear(n_embd, n_embd)

    def forward(self, x):
        """x (B, T, C) -> (B, T, C)."""
        raise NotImplementedError
