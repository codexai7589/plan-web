import math

import numpy as np
import pytest
import torch
import torch.nn.functional as F

import detect as D


def rand_boxes(rng, n, size=100.0):
    xy = rng.uniform(0, size, (n, 2))
    wh = rng.uniform(5, 40, (n, 2))
    return np.concatenate([xy, xy + wh], axis=1)


# ------------------------------------------------------------------ IoU
def test_iou_hand_values():
    a = np.array([[0, 0, 2, 2], [0, 0, 1, 1]], float)
    b = np.array([[1, 1, 3, 3], [0, 0, 2, 2], [5, 5, 6, 6], [2, 0, 4, 2]], float)
    got = D.box_iou(a, b)
    assert got.shape == (2, 4)
    assert math.isclose(got[0, 0], 1 / 7)       # overlap 1, union 4 + 4 - 1
    assert math.isclose(got[0, 1], 1.0)         # identical
    assert got[0, 2] == 0.0                     # far apart
    assert got[0, 3] == 0.0                     # touching edges share no area
    assert math.isclose(got[1, 1], 0.25)        # nested: 1 / 4


def test_iou_symmetric_and_bounded():
    rng = np.random.default_rng(0)
    a, b = rand_boxes(rng, 20), rand_boxes(rng, 15)
    m = D.box_iou(a, b)
    assert np.allclose(m, D.box_iou(b, a).T)
    assert (m >= 0).all() and (m <= 1 + 1e-12).all()
    assert np.allclose(np.diag(D.box_iou(a, a)), 1.0)


# ------------------------------------------------------------------ NMS
def test_nms_hand_example():
    boxes = np.array([[0, 0, 10, 10], [1, 1, 11, 11], [20, 20, 30, 30], [0, 0, 10, 10.5], [21, 21, 30, 30]], float)
    scores = np.array([0.9, 0.8, 0.7, 0.95, 0.6])
    # 3 (0.95) suppresses 0 and 1; 2 (0.7) suppresses 4 (IoU 0.81)
    assert D.nms(boxes, scores, 0.5) == [3, 2]
    # with a very high threshold nothing overlaps enough: every box, best first
    assert D.nms(boxes, scores, 0.99) == [3, 0, 1, 2, 4]


def test_nms_defining_properties():
    """Greedy NMS is the unique answer with these three properties (in score order)."""
    rng = np.random.default_rng(1)
    for trial in range(10):
        boxes, scores = rand_boxes(rng, 60), rng.random(60)
        keep = D.nms(boxes, scores, 0.4)
        assert keep == sorted(keep, key=lambda i: -scores[i])                    # best first
        iou = D.box_iou(boxes, boxes)
        for x in range(len(keep)):
            for y in range(x + 1, len(keep)):
                assert iou[keep[x], keep[y]] <= 0.4                              # survivors do not overlap
        for i in set(range(60)) - set(keep):                                     # every loser was beaten
            assert any(iou[i, k] > 0.4 and scores[k] > scores[i] for k in keep)


def test_nms_ties_and_empty():
    boxes = np.array([[0, 0, 10, 10], [0, 0, 10, 10]], float)
    assert D.nms(boxes, np.array([0.5, 0.5]), 0.5) == [0]
    assert D.nms(np.zeros((0, 4)), np.zeros(0), 0.5) == []


def test_batched_nms_is_per_class():
    boxes = np.array([[0, 0, 10, 10], [0, 0, 10, 10], [1, 0, 10, 10], [50, 50, 60, 60]], float)
    scores = np.array([0.9, 0.8, 0.7, 0.95])
    classes = np.array([0, 1, 0, 1])
    # box 1 is a different class, so box 0 does not suppress it; box 2 is the same class as box 0
    assert D.batched_nms(boxes, scores, classes, 0.5) == [3, 0, 1]


# ------------------------------------------------------------------ matching and AP
def test_match_duplicates_are_false_positives():
    gt = np.array([[0, 0, 10, 10], [20, 0, 30, 10]], float)
    pred = np.array([[0, 0, 10, 10], [0, 0, 10, 9], [20, 0, 30, 10], [50, 50, 60, 60]], float)
    tp = D.match_detections(pred, np.array([0.6, 0.9, 0.7, 0.8]), gt, 0.5)
    # 1 (0.9) takes gt 0 first, so 0 is a duplicate; 3 overlaps nothing
    assert tp.tolist() == [False, True, True, False]


def test_match_falls_back_to_next_best_gt():
    gt = np.array([[0, 0, 10, 10], [2, 0, 12, 10]], float)
    pred = np.array([[1, 0, 11, 10], [1, 0, 11, 10]], float)
    tp = D.match_detections(pred, np.array([0.9, 0.8]), gt, 0.5)
    assert tp.tolist() == [True, True]     # the second takes the other ground truth, still IoU >= 0.5
    assert D.match_detections(pred, np.array([0.9, 0.8]), gt, 0.95).tolist() == [False, False]
    assert D.match_detections(pred, np.array([0.9, 0.8]), np.zeros((0, 4)), 0.5).tolist() == [False, False]


def test_average_precision_hand_example():
    # recall .25 .25 .5 .75 .75 ; precision 1 .5 .667 .75 .6 ; envelope 1 .75 .75 .75 .6
    ap = D.average_precision([1, 0, 1, 1, 0], [0.9, 0.8, 0.7, 0.6, 0.5], 4)
    assert math.isclose(ap, 0.25 * 1 + 0.25 * 0.75 + 0.25 * 0.75)
    # input order does not matter, only the confidences
    assert math.isclose(D.average_precision([0, 1, 1, 0, 1], [0.5, 0.6, 0.7, 0.8, 0.9], 4), ap)


def test_average_precision_edge_cases():
    assert math.isclose(D.average_precision([1, 1, 1], [0.9, 0.8, 0.7], 3), 1.0)
    assert math.isclose(D.average_precision([1, 1], [0.9, 0.8], 4), 0.5)     # half the objects never found
    assert D.average_precision([0, 0], [0.9, 0.8], 2) == 0.0
    assert D.average_precision([], [], 0) == 0.0
    # a false positive ranked first costs more than the same false positive ranked last
    assert D.average_precision([0, 1, 1], [0.9, 0.8, 0.7], 2) < D.average_precision([1, 1, 0], [0.9, 0.8, 0.7], 2)


def test_mean_ap_two_images_two_classes():
    gts = [("a", "cat", [0, 0, 10, 10]), ("a", "dog", [20, 20, 30, 30]), ("b", "cat", [0, 0, 10, 10])]
    preds = [
        ("a", "cat", 0.9, [0, 0, 10, 10]),       # TP
        ("a", "cat", 0.8, [0, 0, 10, 9]),        # duplicate -> FP
        ("b", "cat", 0.7, [0, 0, 10, 10]),       # TP
        ("a", "dog", 0.6, [21, 21, 30, 30]),     # TP (IoU 0.81)
        ("b", "dog", 0.95, [0, 0, 5, 5]),        # FP, no dog in b
    ]
    # cat: TP FP TP with 2 gts -> 0.5 * 1 + 0.5 * (2 / 3); dog: FP TP with 1 gt -> 0.5
    assert math.isclose(D.mean_ap(preds, gts), ((0.5 + 1 / 3) + 0.5) / 2)
    # perfect predictions -> 1.0
    perfect = [(g[0], g[1], 1.0, g[2]) for g in gts]
    assert math.isclose(D.mean_ap(perfect, gts), 1.0)
    # a stricter IoU turns the 0.81 dog match into a miss
    assert D.mean_ap(preds, gts, iou_thr=0.9) < D.mean_ap(preds, gts)


# ------------------------------------------------------------------ letterbox
def test_letterbox_numbers():
    assert D.letterbox(480, 640, 640) == (1.0, 80, 0)
    s, top, left = D.letterbox(720, 1280, 640)
    assert (s, top, left) == (0.5, 140, 0)
    s, top, left = D.letterbox(1000, 500, 640)
    assert math.isclose(s, 0.64) and (top, left) == (0, 160)


def test_letterbox_roundtrip():
    rng = np.random.default_rng(2)
    b = rand_boxes(rng, 10, size=400)
    s, top, left = D.letterbox(500, 900, 640)
    lb = D.to_letterbox(b, s, top, left)
    assert lb[:, [1, 3]].min() >= top - 1e-9                 # boxes land below the top padding
    assert np.allclose(D.from_letterbox(lb, s, top, left), b)
    assert np.allclose(lb[0], [b[0, 0] * s + left, b[0, 1] * s + top, b[0, 2] * s + left, b[0, 3] * s + top])


# ------------------------------------------------------------------ focal loss
def test_focal_reduces_to_bce():
    torch.manual_seed(0)
    x, t = torch.randn(64), (torch.rand(64) > 0.7).float()
    assert torch.allclose(D.sigmoid_focal_loss(x, t, alpha=-1, gamma=0.0),
                          F.binary_cross_entropy_with_logits(x, t))


def test_focal_formula_and_easy_examples():
    x = torch.tensor([4.0, -4.0, 0.0, 2.0])
    t = torch.tensor([1.0, 0.0, 1.0, 0.0])
    p = torch.sigmoid(x)
    pt = torch.where(t == 1, p, 1 - p)
    at = torch.where(t == 1, torch.tensor(0.25), torch.tensor(0.75))
    want = (-at * (1 - pt) ** 2 * torch.log(pt)).mean()
    assert torch.allclose(D.sigmoid_focal_loss(x, t), want, atol=1e-6)
    # a confident correct example is down-weighted far more than a hard one
    easy = D.sigmoid_focal_loss(x[:1], t[:1], alpha=-1) / F.binary_cross_entropy_with_logits(x[:1], t[:1])
    hard = D.sigmoid_focal_loss(x[3:], t[3:], alpha=-1) / F.binary_cross_entropy_with_logits(x[3:], t[3:])
    assert easy < 0.001 and hard > 0.7


def test_focal_has_gradient():
    x = torch.randn(10, requires_grad=True)
    D.sigmoid_focal_loss(x, (torch.rand(10) > 0.5).float()).backward()
    assert x.grad is not None and torch.isfinite(x.grad).all()


# ------------------------------------------------------------------ gradient clipping
def _two_models():
    torch.manual_seed(0)
    m1 = torch.nn.Sequential(torch.nn.Linear(8, 16), torch.nn.ReLU(), torch.nn.Linear(16, 4))
    m2 = torch.nn.Sequential(torch.nn.Linear(8, 16), torch.nn.ReLU(), torch.nn.Linear(16, 4))
    m2.load_state_dict(m1.state_dict())
    x = torch.randn(32, 8) * 10
    for m in (m1, m2):
        (m(x) ** 2).sum().backward()
    return m1, m2


def test_clip_matches_torch():
    m1, m2 = _two_models()
    before = torch.cat([p.grad.flatten() for p in m1.parameters()]).clone()
    total = D.clip_grad_norm(list(m1.parameters()), 1.0)
    want = torch.nn.utils.clip_grad_norm_(m2.parameters(), 1.0)
    assert math.isclose(total, float(want), rel_tol=1e-5)
    assert total > 1.0
    for a, b in zip(m1.parameters(), m2.parameters()):
        assert torch.allclose(a.grad, b.grad, atol=1e-6)
    after = torch.cat([p.grad.flatten() for p in m1.parameters()])
    assert math.isclose(float(after.norm()), 1.0, rel_tol=1e-4)
    assert float(F.cosine_similarity(before, after, dim=0)) > 1 - 1e-6   # direction unchanged


def test_clip_noop_below_threshold_and_skips_missing_grads():
    m1, _ = _two_models()
    extra = torch.nn.Parameter(torch.ones(3))               # never used, so .grad is None
    grads = [p.grad.clone() for p in m1.parameters()]
    total = D.clip_grad_norm(list(m1.parameters()) + [extra], 1e9)
    assert extra.grad is None
    for g, p in zip(grads, m1.parameters()):
        assert torch.equal(g, p.grad)
    assert math.isclose(total, float(torch.cat([g.flatten() for g in grads]).norm()), rel_tol=1e-6)
