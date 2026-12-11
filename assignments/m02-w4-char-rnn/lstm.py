"""M2 W4 project: char-RNN. An LSTM forward pass and temperature sampling, from scratch in NumPy.

Gate order and weight layout follow torch.nn.LSTMCell, so you can load PyTorch weights:
  W_ih (4H, I), W_hh (4H, H), b_ih (4H,), b_hh (4H,); rows are [input i | forget f | cell g | output o].
  i, f, o = sigmoid(...);  g = tanh(...);  c' = f*c + i*g;  h' = o*tanh(c')
"""
import numpy as np


def sigmoid(x):
    """Numerically stable logistic function (no overflow warnings for |x| up to 1e4)."""
    raise NotImplementedError


def lstm_cell(x, h, c, W_ih, W_hh, b_ih, b_hh):
    """One step. x (B, I), h (B, H), c (B, H) -> (h_new (B, H), c_new (B, H))."""
    raise NotImplementedError


def lstm_forward(xs, h0, c0, params):
    """Unroll over time. xs (T, B, I); params = (W_ih, W_hh, b_ih, b_hh).
    -> (hs (T, B, H) with every step's hidden state, (h_T, c_T))."""
    raise NotImplementedError


def build_vocab(text):
    """-> (stoi, itos): every distinct character of `text`, sorted, mapped to 0..V-1 and back."""
    raise NotImplementedError


def encode(text, stoi):
    """str -> list of ints."""
    raise NotImplementedError


def decode(ids, itos):
    """list of ints -> str."""
    raise NotImplementedError


def softmax_with_temperature(logits, temperature=1.0):
    """logits (..., V) -> probabilities (..., V) of softmax(logits / temperature).
    Subtract the max first so logits of 1e4 do not overflow. temperature must be > 0."""
    raise NotImplementedError


def sample_next(logits, temperature, rng):
    """Sample one token id from logits (V,). temperature == 0 means greedy (argmax).
    `rng` is a numpy Generator: use rng.choice (or rng.random) so results are reproducible."""
    raise NotImplementedError
