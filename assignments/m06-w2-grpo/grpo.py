"""M6 W2: GRPO building blocks (PyTorch)."""
import re

import torch


def group_advantages(rewards, normalize_std=True, eps=1e-4):
    """rewards (P, G): P prompts, G completions each. A = r - mean_over_group, divided by
    (std_over_group + eps) if normalize_std (use torch's default unbiased std). -> (P, G)."""
    raise NotImplementedError


def kl_k3(logp, ref_logp):
    """Per-token k3 estimator of KL(pi || ref): exp(ref - logp) - (ref - logp) - 1. Always >= 0."""
    raise NotImplementedError


def grpo_loss(logp, old_logp, ref_logp, adv, mask, clip_eps=0.2, beta=0.04, loss_type="grpo"):
    """logp/old_logp/ref_logp (N, T) per-token log-probs of the sampled tokens; adv (N,) one advantage
    per completion (broadcast over its tokens); mask (N, T) 1 for completion tokens.
    per_token = -( min(ratio * A, clip(ratio, 1-eps, 1+eps) * A) - beta * kl_k3 ), ratio = exp(logp - old_logp)
    Aggregation:
      "grpo":    mean over each sequence's masked tokens, then mean over sequences
      "dr_grpo": sum over all masked tokens / (N * T)
      "token":   sum over all masked tokens / number of masked tokens
    -> scalar."""
    raise NotImplementedError


def countdown_reward(completion, numbers, target):
    """Reward for the Countdown task. The completion must contain <answer>EXPR</answer>.
    0.0: no/malformed answer tag. 0.1: tag present but EXPR invalid, uses numbers not exactly the
    given multiset (each number used exactly once), or doesn't equal target. 1.0: correct.
    EXPR may only contain digits, + - * / ( ) and spaces. Never call eval on anything else."""
    raise NotImplementedError
