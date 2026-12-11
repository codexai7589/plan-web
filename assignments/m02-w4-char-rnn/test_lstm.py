import numpy as np
import torch

import lstm as L

torch.manual_seed(0)
rng = np.random.default_rng(0)


def torch_params(cell):
    return tuple(p.detach().double().numpy() for p in (cell.weight_ih, cell.weight_hh, cell.bias_ih, cell.bias_hh))


def test_sigmoid_is_stable():
    x = np.array([-1e4, -5.0, 0.0, 5.0, 1e4])
    with np.errstate(over="raise"):
        s = L.sigmoid(x)
    np.testing.assert_allclose(s, 1 / (1 + np.exp(-np.clip(x, -50, 50))), atol=1e-12)


def test_cell_matches_torch_lstmcell():
    B, I, H = 4, 5, 7
    cell = torch.nn.LSTMCell(I, H).double()
    x, h, c = rng.standard_normal((B, I)), rng.standard_normal((B, H)), rng.standard_normal((B, H))
    h1, c1 = L.lstm_cell(x, h, c, *torch_params(cell))
    rh, rc = cell(torch.tensor(x), (torch.tensor(h), torch.tensor(c)))
    np.testing.assert_allclose(h1, rh.detach().numpy(), atol=1e-12)
    np.testing.assert_allclose(c1, rc.detach().numpy(), atol=1e-12)


def test_sequence_matches_torch_lstm():
    T, B, I, H = 6, 3, 4, 8
    net = torch.nn.LSTM(I, H).double()
    params = tuple(getattr(net, n).detach().numpy() for n in ("weight_ih_l0", "weight_hh_l0", "bias_ih_l0", "bias_hh_l0"))
    xs = rng.standard_normal((T, B, I))
    h0, c0 = np.zeros((B, H)), np.zeros((B, H))
    hs, (hT, cT) = L.lstm_forward(xs, h0, c0, params)
    ref, (rh, rc) = net(torch.tensor(xs))
    assert hs.shape == (T, B, H)
    np.testing.assert_allclose(hs, ref.detach().numpy(), atol=1e-12)
    np.testing.assert_allclose(hT, rh[0].detach().numpy(), atol=1e-12)
    np.testing.assert_allclose(cT, rc[0].detach().numpy(), atol=1e-12)


def test_vocab_roundtrip():
    text = "First Citizen:\nBefore we proceed any further, hear me speak."
    stoi, itos = L.build_vocab(text)
    assert len(stoi) == len(set(text)) and list(stoi) == sorted(set(text))
    assert L.decode(L.encode(text, stoi), itos) == text


def test_temperature_softmax():
    logits = np.array([2.0, 1.0, 0.1, -1.0])
    p1 = L.softmax_with_temperature(logits, 1.0)
    np.testing.assert_allclose(p1, np.exp(logits) / np.exp(logits).sum())
    cold, hot = L.softmax_with_temperature(logits, 0.1), L.softmax_with_temperature(logits, 100.0)
    assert cold[0] > 0.99 and np.allclose(cold.sum(), 1)
    assert np.allclose(hot, 0.25, atol=0.01)
    big = L.softmax_with_temperature(np.array([1e4, 0.0, -1e4]), 1.0)
    assert np.all(np.isfinite(big)) and np.isclose(big[0], 1.0)
    batch = L.softmax_with_temperature(rng.standard_normal((3, 5)), 0.7)
    np.testing.assert_allclose(batch.sum(axis=-1), 1.0)


def test_sampling_follows_the_distribution():
    logits = np.log(np.array([0.5, 0.3, 0.15, 0.05]))
    r = np.random.default_rng(123)
    draws = np.array([L.sample_next(logits, 1.0, r) for _ in range(20000)])
    freq = np.bincount(draws, minlength=4) / len(draws)
    np.testing.assert_allclose(freq, [0.5, 0.3, 0.15, 0.05], atol=0.015)
    assert L.sample_next(logits, 0, r) == 0  # temperature 0 is greedy
    # same seed -> same samples
    a = [L.sample_next(logits, 1.0, np.random.default_rng(7)) for _ in range(5)]
    b = [L.sample_next(logits, 1.0, np.random.default_rng(7)) for _ in range(5)]
    assert a == b
