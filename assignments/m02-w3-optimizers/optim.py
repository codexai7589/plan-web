"""M2 W3: optimizers from scratch. Use @torch.no_grad() in step(); state lives in self.state[p]."""
import math

import torch


class SGD(torch.optim.Optimizer):
    def __init__(self, params, lr=0.01, momentum=0.0, nesterov=False, weight_decay=0.0):
        super().__init__(params, dict(lr=lr, momentum=momentum, nesterov=nesterov, weight_decay=weight_decay))

    @torch.no_grad()
    def step(self):
        raise NotImplementedError


class RMSprop(torch.optim.Optimizer):
    def __init__(self, params, lr=0.01, alpha=0.99, eps=1e-8):
        super().__init__(params, dict(lr=lr, alpha=alpha, eps=eps))

    @torch.no_grad()
    def step(self):
        raise NotImplementedError


class Adam(torch.optim.Optimizer):
    def __init__(self, params, lr=1e-3, betas=(0.9, 0.999), eps=1e-8, weight_decay=0.0):
        super().__init__(params, dict(lr=lr, betas=betas, eps=eps, weight_decay=weight_decay))

    @torch.no_grad()
    def step(self):
        raise NotImplementedError


class AdamW(torch.optim.Optimizer):
    def __init__(self, params, lr=1e-3, betas=(0.9, 0.999), eps=1e-8, weight_decay=0.01):
        super().__init__(params, dict(lr=lr, betas=betas, eps=eps, weight_decay=weight_decay))

    @torch.no_grad()
    def step(self):
        raise NotImplementedError


def warmup_cosine(step, warmup, total, max_lr, min_lr=0.0):
    """Linear warmup from 0 to max_lr over `warmup` steps (step 0 -> max_lr / warmup... define it as
    max_lr * (step + 1) / warmup), then cosine decay from max_lr to min_lr at step == total.
    After total: min_lr."""
    raise NotImplementedError


def bytes_per_param(optimizer, mixed_precision=False):
    """Training memory per parameter for weights + grads + optimizer state.
    optimizer in {"sgd", "momentum", "adam"}. fp32: 4 bytes each.
    mixed_precision=True: bf16 weights (2) + bf16 grads (2) + fp32 master weights (4) + fp32 states.
    e.g. adam fp32 -> 16."""
    raise NotImplementedError
