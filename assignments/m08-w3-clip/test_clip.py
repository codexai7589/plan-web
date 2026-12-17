import math

import torch

import clip_loss as C

torch.manual_seed(0)
DT = torch.float64


def naive_clip_loss(img, txt, logit_scale):
    """Term by term, straight from the definition."""
    B = img.shape[0]
    s = math.exp(min(float(logit_scale), math.log(100)))
    img = img / img.norm(dim=1, keepdim=True)
    txt = txt / txt.norm(dim=1, keepdim=True)
    total = 0.0
    for i in range(B):
        row = torch.stack([s * img[i] @ txt[j] for j in range(B)])
        col = torch.stack([s * img[j] @ txt[i] for j in range(B)])
        total += -(row[i] - torch.logsumexp(row, 0)) - (col[i] - torch.logsumexp(col, 0))
    return total / (2 * B)


def test_matches_the_definition():
    img, txt = torch.randn(6, 5, dtype=DT), torch.randn(6, 5, dtype=DT)
    for ls in (0.0, math.log(1 / 0.07), 3.0):
        torch.testing.assert_close(C.clip_loss(img, txt, torch.tensor(ls, dtype=DT)), naive_clip_loss(img, txt, ls))


def test_symmetric_and_scale_free():
    img, txt, ls = torch.randn(8, 4, dtype=DT), torch.randn(8, 4, dtype=DT), torch.tensor(2.0, dtype=DT)
    torch.testing.assert_close(C.clip_loss(img, txt, ls), C.clip_loss(txt, img, ls))
    scale = torch.rand(8, 1, dtype=DT) * 10 + 0.1
    torch.testing.assert_close(C.clip_loss(img * scale, txt, ls), C.clip_loss(img, txt, ls))


def test_uninformative_embeddings_give_log_b():
    B = 16
    same = torch.ones(B, 4, dtype=DT)
    for ls in (0.0, 2.0, 4.0):
        torch.testing.assert_close(C.clip_loss(same, same, torch.tensor(ls, dtype=DT)), torch.tensor(math.log(B), dtype=DT))
    img, txt = torch.randn(B, 4, dtype=DT), torch.randn(B, 4, dtype=DT)
    torch.testing.assert_close(C.clip_loss(img, txt, torch.tensor(-30.0, dtype=DT)), torch.tensor(math.log(B), dtype=DT))


def test_temperature_is_clamped_at_100():
    img, txt = torch.randn(8, 4, dtype=DT), torch.randn(8, 4, dtype=DT)
    big = torch.tensor(10.0, dtype=DT, requires_grad=True)
    torch.testing.assert_close(C.clip_loss(img, txt, big), C.clip_loss(img, txt, torch.tensor(math.log(100), dtype=DT)))
    C.clip_loss(img, txt, big).backward()
    assert big.grad.item() == 0.0                    # clamped: no gradient
    small = torch.tensor(1.0, dtype=DT, requires_grad=True)
    C.clip_loss(img, txt, small).backward()
    assert small.grad.item() != 0.0


def test_perfect_pairs():
    e = torch.eye(8, dtype=DT)
    assert C.clip_loss(e, e, torch.tensor(math.log(100), dtype=DT)).item() < 1e-6


def test_zero_shot_classify():
    protos = torch.randn(5, 16)
    labels = torch.randint(0, 5, (40,))
    imgs = 3 * protos[labels] + 0.3 * torch.randn(40, 16)
    assert torch.equal(C.zero_shot_classify(imgs, protos), labels)
    assert torch.equal(C.zero_shot_classify(imgs, protos * torch.rand(5, 1) * 9 + 0.1), labels)  # cosine, not dot


def test_recall_at_k():
    e = torch.eye(8)
    assert C.retrieval_recall_at_k(e, e, 1) == 1.0
    shifted = e[[0, 1, 2, 3, 5, 6, 7, 4]]          # captions 4..7 belong to other images
    assert C.retrieval_recall_at_k(e, shifted, 1) == 0.5
    assert C.retrieval_recall_at_k(e, shifted, 8) == 1.0


def test_tiny_clip_learns_to_retrieve():
    g = torch.Generator().manual_seed(0)
    A = torch.randn(10, 12, generator=g)

    def batch(n):
        x = torch.randn(n, 10, generator=g)                     # "images"
        return x, x @ A + 0.3 * torch.randn(n, 12, generator=g)  # "captions" that describe them, with noise

    img_enc, txt_enc = torch.nn.Linear(10, 16), torch.nn.Linear(12, 16)
    logit_scale = torch.nn.Parameter(torch.tensor(math.log(1 / 0.07)))
    opt = torch.optim.Adam([*img_enc.parameters(), *txt_enc.parameters(), logit_scale], lr=1e-2)
    x, y = batch(256)
    with torch.no_grad():
        before = C.retrieval_recall_at_k(img_enc(x), txt_enc(y), 1)
    for _ in range(300):
        xb, yb = batch(128)
        loss = C.clip_loss(img_enc(xb), txt_enc(yb), logit_scale)
        opt.zero_grad()
        loss.backward()
        opt.step()
    with torch.no_grad():
        after = C.retrieval_recall_at_k(img_enc(x), txt_enc(y), 1)
    assert before < 0.1 and after > 0.9
    assert logit_scale.exp().item() > 1 / 0.07                # it learned to sharpen
