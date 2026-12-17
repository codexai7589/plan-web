import math

import pytest
import torch
import torch.nn as nn
import torch.nn.functional as F

import vlm as V


# ------------------------------------------------------------------ vision input
def test_patchify_is_a_strided_conv():
    torch.manual_seed(0)
    x = torch.randn(2, 3, 32, 32)
    P = V.patchify(x, 8)
    assert P.shape == (2, 16, 192)
    torch.testing.assert_close(P[0, 0], x[0, :, :8, :8].reshape(-1))       # first patch = top-left
    torch.testing.assert_close(P[1, 1], x[1, :, :8, 8:16].reshape(-1))     # then to the right
    W = torch.randn(64, 192)
    conv = F.conv2d(x, W.view(64, 3, 8, 8), stride=8)                      # (2, 64, 4, 4)
    torch.testing.assert_close(P @ W.T, conv.flatten(2).transpose(1, 2), atol=1e-4, rtol=1e-4)


def test_sincos_2d():
    pe = V.sincos_2d(4, 6, 32)
    assert pe.shape == (24, 32) and pe.dtype == torch.float32
    q = 8
    torch.testing.assert_close(pe[0], torch.cat([torch.zeros(q), torch.ones(q), torch.zeros(q), torch.ones(q)]))
    row, col = 2, 5
    omega = 1.0 / 10000 ** (torch.arange(q, dtype=torch.float64) / q)
    expect = torch.cat([(row * omega).sin(), (row * omega).cos(), (col * omega).sin(), (col * omega).cos()]).float()
    torch.testing.assert_close(pe[row * 6 + col], expect)
    assert len({tuple(v.tolist()) for v in pe}) == 24                     # every patch has its own position


def test_patch_embed_and_projector():
    torch.manual_seed(1)
    pe = V.PatchEmbed(32, 8, 3, 48)
    out = pe(torch.randn(2, 3, 32, 32))
    assert out.shape == (2, 17, 48)
    torch.testing.assert_close(out[:, 0], pe.cls.expand(2, -1, -1)[:, 0])   # [CLS] first, no position
    assert "pos" in dict(pe.named_buffers()) and not any(n == "pos" for n, _ in pe.named_parameters())
    pr = V.Projector(48, 96)
    y = pr(out)
    assert y.shape == (2, 17, 96)
    torch.testing.assert_close(y, pr.fc2(F.gelu(pr.fc1(out))))


# ------------------------------------------------------------------ multimodal sequence
IMG = 99


def test_splice_image_tokens():
    ids = torch.tensor([[5, IMG, 6, 7], [IMG, 8, 9, 10]])
    D, N = 4, 3
    text = torch.arange(2 * 4 * D, dtype=torch.float32).view(2, 4, D)
    img = -torch.ones(2, N, D) * torch.tensor([1.0, 2.0]).view(2, 1, 1)
    labels = torch.tensor([[-100, -100, 6, 7], [-100, 8, 9, 10]])
    emb, lab, start = V.splice_image(ids, text, img, IMG, labels)
    assert emb.shape == (2, 6, D) and start.tolist() == [1, 0]
    torch.testing.assert_close(emb[0, 0], text[0, 0])
    torch.testing.assert_close(emb[0, 1:4], img[0])
    torch.testing.assert_close(emb[0, 4:], text[0, 2:])
    torch.testing.assert_close(emb[1, :3], img[1])
    assert lab.tolist() == [[-100, -100, -100, -100, 6, 7], [-100, -100, -100, 8, 9, 10]]
    assert V.splice_image(ids, text, img, IMG)[1] is None


def test_assistant_only_loss():
    ids = torch.tensor([[1, 2, 3, 4, 5, 6]])
    roles = torch.tensor([[0, 0, 0, 1, 1, 1]])                             # user prompt, then the answer
    lab = V.assistant_labels(ids, roles)
    assert lab.tolist() == [[-100, -100, -100, 4, 5, 6]]
    torch.manual_seed(2)
    logits = torch.randn(1, 6, 10)
    base = V.lm_loss(logits, lab)
    expect = F.cross_entropy(logits[0, 2:5], torch.tensor([4, 5, 6]))     # positions 2..4 predict tokens 3..5
    torch.testing.assert_close(base, expect)
    noisy = logits.clone()
    noisy[0, :2] = torch.randn(2, 10) * 50                                 # predicting prompt tokens is not trained
    torch.testing.assert_close(V.lm_loss(noisy, lab), base)


# ------------------------------------------------------------------ generative pieces
def test_vector_quantizer_forward():
    torch.manual_seed(3)
    vq = V.VectorQuantizer(K=8, D=4, beta=0.25)
    z = torch.randn(2, 5, 4)
    zq, loss, idx = vq(z)
    d = ((z.unsqueeze(-2) - vq.codebook.weight) ** 2).sum(-1)
    assert idx.shape == (2, 5) and torch.equal(idx, d.argmin(-1))
    torch.testing.assert_close(zq, vq.codebook.weight[idx])
    mse = ((vq.codebook.weight[idx] - z) ** 2).mean()
    torch.testing.assert_close(loss, 1.25 * mse)


def test_vector_quantizer_gradients():
    torch.manual_seed(4)
    vq = V.VectorQuantizer(K=8, D=4, beta=0.25)
    z = torch.randn(3, 4, requires_grad=True)
    zq, loss, idx = vq(z)
    g = torch.randn(3, 4)
    ((zq * g).sum() + loss).backward()
    e = vq.codebook.weight[idx].detach()
    torch.testing.assert_close(z.grad, g + 0.25 * 2 * (z.detach() - e) / z.numel())   # straight-through + commitment
    expect = torch.zeros(8, 4)
    expect.index_add_(0, idx, 2 * (e - z.detach()) / z.numel())                         # codebook loss only
    torch.testing.assert_close(vq.codebook.weight.grad, expect)


def test_cfg_and_condition_dropout():
    u, c = torch.tensor([1.0, 2.0]), torch.tensor([3.0, 0.0])
    torch.testing.assert_close(V.cfg(u, c, 0.0), u)
    torch.testing.assert_close(V.cfg(u, c, 1.0), c)
    torch.testing.assert_close(V.cfg(u, c, 3.0), torch.tensor([7.0, -4.0]))
    ids = torch.arange(1, 20001)
    out = V.drop_condition(ids, 0.1, 0, torch.Generator().manual_seed(0))
    frac = (out == 0).float().mean().item()
    assert 0.09 < frac < 0.11 and torch.equal(out[out != 0], ids[out != 0])
    again = V.drop_condition(ids, 0.1, 0, torch.Generator().manual_seed(0))
    assert torch.equal(out, again)
