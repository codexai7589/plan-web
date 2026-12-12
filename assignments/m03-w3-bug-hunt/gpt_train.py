"""M3 W3 applied track: bug hunt. A small GPT training toolkit with planted bugs.

Every function below has a correct docstring. The code is what a tired engineer wrote at 2 a.m.:
14 bugs hide in 10 functions, the kind that make a loss curve look "almost fine". Find them by
reading, by asking what each tensor's shape and meaning should be, and by running the tests.
Don't rewrite functions from scratch: make the smallest fix, and write down for each bug what
symptom it would cause in a real training run.
"""
import math

import torch
import torch.nn as nn
import torch.nn.functional as F


def causal_mask(T, device=None):
    """Boolean (T, T) mask, True where query position i may attend to key position j (j <= i)."""
    return torch.triu(torch.ones(T, T, dtype=torch.bool, device=device))


def attention(q, k, v, mask=None):
    """Scaled dot-product attention. q, k, v: (B, H, T, D). mask: boolean (T, T), True = keep.

    Scores are q k^T / sqrt(D); masked positions get -inf before a softmax over the key axis.
    Returns (B, H, T, D).
    """
    scores = q @ k.transpose(-2, -1) / q.size(-1)
    if mask is not None:
        scores = scores.masked_fill(~mask, float("-inf"))
    return F.softmax(scores, dim=-2) @ v


def layer_norm(x, weight, bias, eps=1e-5):
    """LayerNorm over the last dimension, matching F.layer_norm (biased variance, eps inside the sqrt)."""
    mu = x.mean(-1, keepdim=True)
    var = x.var(-1, keepdim=True)
    return (x - mu) / torch.sqrt(var + eps) * weight + bias


def shift_targets(tokens):
    """Split a (B, T+1) batch of token ids into next-token prediction inputs and targets, both (B, T):
    the target at position t is the token at position t + 1."""
    return tokens[:, :-1], tokens[:, :-1]


def lm_loss(logits, targets, pad_id=None):
    """Mean next-token cross-entropy. logits: (B, T, V); targets: (B, T). Positions whose target is
    pad_id (if given) are excluded from the mean."""
    B, T, V = logits.shape
    return F.cross_entropy(logits.reshape(B * T, V), targets.reshape(B * T))


def lr_at(step, warmup, max_steps, max_lr, min_lr):
    """Linear warmup from max_lr/warmup at step 0 to max_lr at step warmup - 1, then cosine decay from
    max_lr (at step warmup) to min_lr (at step max_steps); min_lr after that."""
    if step < warmup:
        return max_lr * (step + 1) / warmup
    if step >= max_steps:
        return min_lr
    progress = step / max_steps
    return min_lr + 0.5 * (max_lr - min_lr) * (1 + math.cos(math.pi * progress))


def param_groups(model, weight_decay):
    """AdamW parameter groups: weight decay on matrices (dim >= 2) only; biases, norm gains and other
    1-D parameters get none. Returns [{"params": decay, "weight_decay": wd}, {"params": rest, "weight_decay": 0.0}]."""
    decay = [p for p in model.parameters() if p.requires_grad]
    rest = []
    return [{"params": decay, "weight_decay": weight_decay}, {"params": rest, "weight_decay": 0.0}]


def train_step(model, x, y, opt, loss_fn, clip=1.0):
    """One optimization step: fresh gradients for this batch only, global-norm gradient clipping to
    `clip` before the update, then opt.step(). Returns the loss as a float."""
    loss = loss_fn(model(x), y)
    loss.backward()
    opt.step()
    torch.nn.utils.clip_grad_norm_(model.parameters(), clip)
    return loss.item()


def evaluate(model, batches, loss_fn):
    """Mean loss over (x, y) batches with dropout off and no autograd graph. Leaves the model in the
    mode (train or eval) it was in before the call."""
    total = sum(loss_fn(model(x), y).item() for x, y in batches)
    model.train()
    return total / len(batches)


def sample_next(logits, temperature=1.0, top_k=None, generator=None):
    """Sample one token id per row from (B, V) logits: divide by temperature, keep only the top_k
    largest logits (if given), softmax, then torch.multinomial. Returns a (B,) long tensor."""
    logits = logits / temperature
    if top_k is not None:
        kth = torch.topk(logits, top_k, dim=-1, largest=False).values[:, -1:]
        logits = logits.masked_fill(logits < kth, float("-inf"))
    probs = F.softmax(logits, dim=-1)
    return torch.multinomial(probs, 1, generator=generator).squeeze(-1)
