import numpy as np
import pytest

import ssl_losses as S


def test_nt_xent():
    z = np.eye(4)
    aligned = S.nt_xent(z, z, 0.5)
    rng = np.random.default_rng(0)
    rand = np.mean([S.nt_xent(rng.normal(size=(4, 4)), rng.normal(size=(4, 4)), 0.5) for _ in range(50)])
    assert aligned < rand
    # by hand: each row sees its positive at sim 1/tau and 6 others at 0 (orthogonal) -> -log(e^2 / (e^2 + 6))
    assert aligned == pytest.approx(-np.log(np.e ** 2 / (np.e ** 2 + 6)))
    assert S.nt_xent(z, z, 0.1) < aligned                                     # sharper with a lower temperature
    a, b = rng.normal(size=(5, 3)), rng.normal(size=(5, 3))
    assert S.nt_xent(a, b, 0.2) == pytest.approx(S.nt_xent(b, a, 0.2))
    assert S.nt_xent(3 * a, b, 0.2) == pytest.approx(S.nt_xent(a, b, 0.2))  # scale-invariant (normalized)


def test_info_nce():
    rng = np.random.default_rng(1)
    q, k = rng.normal(size=(8, 16)), rng.normal(size=(8, 16))
    assert S.info_nce(q, k, 1e6) == pytest.approx(np.log(8), rel=1e-4)      # no signal: log N
    assert S.info_nce(q, q, 0.05) < 0.01


def test_byol_and_ema():
    p = np.array([[1.0, 0.0], [0.0, 2.0]])
    assert S.byol_loss(p, 3 * p) == pytest.approx(0.0)
    assert S.byol_loss(p, -p) == pytest.approx(4.0)
    t = S.ema_update([np.zeros(3)], [np.ones(3)], 0.99)
    np.testing.assert_allclose(t[0], 0.01)
    assert S.ema_update([np.ones(2)], [np.zeros(2)], 1.0)[0].tolist() == [1, 1]


def test_dino_centering_and_sharpening():
    K = 5
    collapsed = np.tile(np.array([10.0, 0, 0, 0, 0]), (8, 1))                 # the teacher says class 0 for everything
    center = collapsed.mean(0)
    student = np.zeros((8, K))
    # centering removes the dominant dimension: the teacher target becomes uniform, loss = log K for a flat student
    assert S.dino_loss(student, collapsed, center) == pytest.approx(np.log(K))
    c = S.update_center(np.zeros(K), collapsed, 0.9)
    np.testing.assert_allclose(c, 0.1 * center)
    rng = np.random.default_rng(2)
    t = rng.normal(size=(8, K))
    ent = lambda tau: -np.mean(np.sum(np.exp(S.log_softmax(t / tau)) * S.log_softmax(t / tau), -1))
    assert ent(0.04) < ent(1.0)                                               # a low teacher temperature sharpens


def test_mae_mask():
    ids, mask = S.mae_random_mask(196, 0.75, np.random.default_rng(3))
    assert len(ids) == 49 and len(set(ids.tolist())) == 49
    assert mask.sum() == 147 and np.all(mask[ids] == 0)


def test_ridge_probe():
    rng = np.random.default_rng(4)
    y = rng.integers(0, 3, 600)
    good = np.eye(3)[y] * 3 + rng.normal(size=(600, 3))
    bad = rng.normal(size=(600, 3))
    assert S.ridge_probe(good[:400], y[:400], good[400:], y[400:]) > 0.9
    assert S.ridge_probe(bad[:400], y[:400], bad[400:], y[400:]) < 0.5
