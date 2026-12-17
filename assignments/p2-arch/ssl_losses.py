"""Phase 2, week 74: self-supervised learning. SimCLR's NT-Xent and the InfoNCE loss, BYOL's normalized
regression loss, the EMA teacher shared by BYOL and DINO, DINO's centering and sharpening, MAE's random
masking, and a ridge linear probe to measure what an encoder learned.
"""
import numpy as np


def l2_normalize(x, axis=-1, eps=1e-12):
    """x / max(||x||, eps) along axis."""
    raise NotImplementedError


def log_softmax(x, axis=-1):
    """Stable log-softmax along axis."""
    raise NotImplementedError


def nt_xent(z1, z2, tau):
    """SimCLR loss for N positive pairs. z = l2_normalize(concat(z1, z2)) (2N, d); sim = z zᵀ / tau with the
    diagonal set to -inf; the positive of row i is row (i + N) mod 2N; loss = mean_i -log_softmax(sim_i)[pos_i]."""
    raise NotImplementedError


def info_nce(q, k, tau):
    """InfoNCE / CLIP-style one-directional loss: logits = l2_normalize(q) l2_normalize(k)ᵀ / tau, the positive of
    query i is key i; loss = mean cross-entropy."""
    raise NotImplementedError


def byol_loss(p, z):
    """BYOL: mean over the batch of ||normalize(p) - normalize(z)||² = 2 - 2 cos(p, z)."""
    raise NotImplementedError


def ema_update(teacher, student, m):
    """teacher = m * teacher + (1 - m) * student, for each array in the two lists."""
    raise NotImplementedError


def dino_loss(student_logits, teacher_logits, center, tau_s=0.1, tau_t=0.04):
    """DINO: p_t = softmax((teacher - center) / tau_t) (centered and sharpened, no gradient), loss =
    mean over the batch of -sum p_t log_softmax(student / tau_s)."""
    raise NotImplementedError


def update_center(center, teacher_logits, m=0.9):
    """center = m * center + (1 - m) * mean of the teacher logits over the batch."""
    raise NotImplementedError


def mae_random_mask(n_patches, mask_ratio, rng):
    """MAE masking: n_keep = int(n_patches * (1 - mask_ratio)); ids_shuffle = argsort(rng.random(n_patches));
    ids_keep = ids_shuffle[:n_keep]; mask (n_patches,) is 1 where a patch is removed, 0 where kept.
    Returns (ids_keep, mask)."""
    raise NotImplementedError


def ridge_probe(Xtr, ytr, Xte, yte, lam=1e-3):
    """Linear probe: ridge regression onto one-hot labels with a bias column, W = (XᵀX + lam I)⁻¹ XᵀY; predict
    argmax. Returns test accuracy."""
    raise NotImplementedError
