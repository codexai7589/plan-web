"""M8 W2: a TopK sparse autoencoder (Gao et al. 2024, "Scaling and evaluating sparse autoencoders").

x (batch, d_model) -> z (batch, n_latents) with at most k non-zeros -> x_hat (batch, d_model).
"""
import torch
import torch.nn as nn


class TopKSAE(nn.Module):
    def __init__(self, d_model, n_latents, k):
        """Parameters the tests read: W_enc (d_model, n_latents), b_enc (n_latents,),
        W_dec (n_latents, d_model), b_dec (d_model,), and the int k.
        Init: random W_dec rows scaled to unit norm, W_enc = W_dec.T (tied init, a copy), zero biases."""
        raise NotImplementedError

    def encode(self, x):
        """pre = (x - b_dec) @ W_enc + b_enc; keep the k largest entries of each row, apply ReLU to them,
        set everything else to 0."""
        raise NotImplementedError

    def decode(self, z):
        """z @ W_dec + b_dec."""
        raise NotImplementedError

    def forward(self, x):
        """-> (x_hat, z)."""
        raise NotImplementedError


def sae_loss(x, x_hat):
    """Normalized MSE: Σ (x - x_hat)² / Σ (x - mean_over_batch(x))², the fraction of variance NOT explained.
    0 is perfect; predicting the batch mean gives 1."""
    raise NotImplementedError


@torch.no_grad()
def normalize_decoder_(sae):
    """Rescale every row of W_dec to unit norm, in place (call after each optimizer step)."""
    raise NotImplementedError


@torch.no_grad()
def remove_parallel_grad_(sae):
    """Remove from each row of W_dec.grad its component along that (unit-norm) row, in place
    (call between backward() and step()), so a step moves along the unit sphere instead of growing the norm."""
    raise NotImplementedError


class DeadLatentTracker:
    """Counts, for every latent, the tokens seen since it last fired (z > 0)."""

    def __init__(self, n_latents, window):
        """since: a long tensor (n_latents,) of zeros; window: tokens without firing that make a latent dead."""
        raise NotImplementedError

    def update(self, z):
        """z (batch, n_latents): add the batch size to every counter, then reset the latents that fired."""
        raise NotImplementedError

    def dead(self):
        """-> bool tensor (n_latents,): True where since >= window."""
        raise NotImplementedError

    def fraction_dead(self):
        raise NotImplementedError
