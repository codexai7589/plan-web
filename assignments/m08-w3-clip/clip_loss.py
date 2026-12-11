"""M8 W3: the CLIP objective (Radford et al. 2021), from scratch in PyTorch.

img_emb and txt_emb are (B, D) batches in which row i of one matches row i of the other.
"""
import math

import torch
import torch.nn.functional as F


def clip_loss(img_emb, txt_emb, logit_scale):
    """Symmetric InfoNCE. L2-normalize both, logits = s · img @ txt.T with s = exp(logit_scale), where
    logit_scale (a scalar tensor, CLIP starts it at log(1 / 0.07)) is first clamped to at most log(100).
    -> the mean of cross-entropy(logits, arange(B)) and cross-entropy(logits.T, arange(B))."""
    raise NotImplementedError


def zero_shot_classify(img_emb, class_emb):
    """class_emb (C, D): one text embedding per class ("a photo of a {class}").
    -> (B,) long: the class with the highest cosine similarity for each image."""
    raise NotImplementedError


def retrieval_recall_at_k(img_emb, txt_emb, k):
    """Image -> text retrieval: the fraction of images whose own caption (same row) is among the k
    captions with the highest cosine similarity. -> float."""
    raise NotImplementedError
