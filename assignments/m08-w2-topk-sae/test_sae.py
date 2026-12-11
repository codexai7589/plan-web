import torch

import sae as S

torch.manual_seed(0)


def test_init():
    sae = S.TopKSAE(16, 64, k=4)
    assert sae.W_enc.shape == (16, 64) and sae.W_dec.shape == (64, 16)
    assert sae.b_enc.shape == (64,) and sae.b_dec.shape == (16,) and sae.k == 4
    torch.testing.assert_close(sae.W_dec.norm(dim=1), torch.ones(64))
    torch.testing.assert_close(sae.W_enc, sae.W_dec.t())
    with torch.no_grad():
        sae.W_enc.zero_()
    assert sae.W_dec.abs().sum() > 0          # a copy, not the same storage
    assert not sae.b_enc.any() and not sae.b_dec.any()
    assert len(list(sae.parameters())) == 4


def test_encode_is_topk_relu_of_the_right_preactivation():
    sae = S.TopKSAE(8, 32, k=3)
    with torch.no_grad():
        sae.b_enc.normal_()
        sae.b_dec.normal_()
    x = torch.randn(50, 8)
    z = sae.encode(x)
    pre = (x - sae.b_dec) @ sae.W_enc + sae.b_enc
    assert z.shape == (50, 32) and (z >= 0).all()
    assert ((z > 0).sum(dim=1) <= 3).all()
    top = pre.topk(3, dim=1).indices
    expected = torch.zeros_like(pre).scatter(1, top, pre.gather(1, top).clamp(min=0))
    torch.testing.assert_close(z, expected)
    x_hat, z2 = sae(x)
    torch.testing.assert_close(z2, z)
    torch.testing.assert_close(x_hat, z @ sae.W_dec + sae.b_dec)


def test_sae_loss():
    x = torch.randn(64, 10)
    assert S.sae_loss(x, x).item() == 0.0
    mean = x.mean(dim=0, keepdim=True).expand_as(x)
    torch.testing.assert_close(S.sae_loss(x, mean), torch.tensor(1.0))
    x_hat = x + 0.1 * torch.randn_like(x)
    torch.testing.assert_close(S.sae_loss(3 * x, 3 * x_hat), S.sae_loss(x, x_hat))  # scale-free


def test_decoder_norm_helpers():
    sae = S.TopKSAE(8, 16, k=2)
    with torch.no_grad():
        sae.W_dec.mul_(torch.rand(16, 1) * 5 + 0.1)
    direction = sae.W_dec.detach() / sae.W_dec.detach().norm(dim=1, keepdim=True)
    S.normalize_decoder_(sae)
    torch.testing.assert_close(sae.W_dec.norm(dim=1), torch.ones(16))
    torch.testing.assert_close(sae.W_dec.detach(), direction)
    x = torch.randn(32, 8)
    S.sae_loss(x, sae(x)[0]).backward()
    g = sae.W_dec.grad.clone()
    W = sae.W_dec.detach()
    S.remove_parallel_grad_(sae)
    torch.testing.assert_close((sae.W_dec.grad * W).sum(dim=1), torch.zeros(16), atol=1e-6, rtol=0)
    torch.testing.assert_close(sae.W_dec.grad, g - (g * W).sum(dim=1, keepdim=True) * W)


def test_only_active_latents_get_encoder_gradient():
    sae = S.TopKSAE(8, 64, k=2)
    x = torch.randn(4, 8)
    x_hat, z = sae(x)
    S.sae_loss(x, x_hat).backward()
    inactive = (z == 0).all(dim=0)
    assert inactive.sum() > 0
    assert (sae.W_enc.grad[:, inactive] == 0).all()


def test_dead_latent_tracker():
    t = S.DeadLatentTracker(4, window=10)
    z = torch.zeros(4, 4)
    z[0, 0] = 1.0
    t.update(z)
    assert t.since.tolist() == [0, 4, 4, 4]
    t.update(torch.zeros(4, 4))
    assert t.since.tolist() == [4, 8, 8, 8] and not t.dead().any()
    z = torch.zeros(4, 4)
    z[2, 1] = 0.5
    t.update(z)
    assert t.since.tolist() == [8, 0, 12, 12]
    assert t.dead().tolist() == [False, False, True, True] and t.fraction_dead() == 0.5


def planted(n, features, g, p_on=3 / 64):
    on = (torch.rand(n, features.shape[0], generator=g) < p_on).float()
    return (on * (0.5 + torch.rand(n, features.shape[0], generator=g))) @ features


def test_recovers_planted_features():
    # 64 ground-truth directions in 32-d, about 3 active per sample: a toy model of superposition
    torch.manual_seed(1)
    g = torch.Generator().manual_seed(1)
    features = torch.randn(64, 32, generator=g)
    features /= features.norm(dim=1, keepdim=True)
    sae = S.TopKSAE(32, 128, k=4)
    with torch.no_grad():
        sae.b_dec.copy_(planted(4096, features, g).mean(dim=0))
    opt = torch.optim.Adam(sae.parameters(), lr=3e-3)
    for _ in range(1500):
        x = planted(512, features, g)
        loss = S.sae_loss(x, sae(x)[0])
        opt.zero_grad()
        loss.backward()
        S.remove_parallel_grad_(sae)
        opt.step()
        S.normalize_decoder_(sae)
    x = planted(8192, features, g)
    with torch.no_grad():
        explained = 1 - S.sae_loss(x, sae(x)[0]).item()
        best_cos = (features @ sae.W_dec.t()).max(dim=1).values
    assert explained > 0.8
    assert (best_cos > 0.9).float().mean() >= 0.9   # nearly every planted feature has its own latent
