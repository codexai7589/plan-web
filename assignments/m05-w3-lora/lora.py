"""M5 W3: LoRA layer."""
import math

import torch
import torch.nn as nn


class LoRALinear(nn.Module):
    def __init__(self, base: nn.Linear, r=8, alpha=16):
        super().__init__()
        self.base = base
        self.r, self.alpha = r, alpha
        self.scaling = alpha / r
        self.merged = False
        # TODO: freeze base params; create self.A (r, in_features) and self.B (out_features, r) as nn.Parameters
        raise NotImplementedError

    def forward(self, x):
        """If merged: just the base layer. Else base(x) + lora path."""
        raise NotImplementedError

    @torch.no_grad()
    def merge(self):
        raise NotImplementedError

    @torch.no_grad()
    def unmerge(self):
        raise NotImplementedError


def inject_lora(model, target_names=("q_proj", "v_proj"), r=8, alpha=16):
    """Replace every nn.Linear whose attribute name is in target_names with LoRALinear(base). -> model."""
    raise NotImplementedError


def count_trainable(model):
    return sum(p.numel() for p in model.parameters() if p.requires_grad)
