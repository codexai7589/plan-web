"""M5 W4: preference losses (PyTorch)."""
import torch
import torch.nn.functional as F


def sequence_logprob(logits, labels, mask):
    """logits (B, T, V) where logits[:, t] is the distribution for labels[:, t] (already aligned);
    labels (B, T) ints; mask (B, T) 1 for response tokens, 0 for prompt/padding.
    -> (B,) sum over masked tokens of log p(label)."""
    raise NotImplementedError


def bradley_terry_loss(r_chosen, r_rejected):
    """Mean of -log sigmoid(r_chosen - r_rejected). Stable (use logsigmoid). -> scalar."""
    raise NotImplementedError


def dpo_loss(pi_chosen, pi_rejected, ref_chosen, ref_rejected, beta=0.1):
    """All inputs (B,) summed sequence log-probs.
    -> (loss scalar, chosen_rewards (B,), rejected_rewards (B,)), rewards = beta * (pi - ref), detached."""
    raise NotImplementedError
