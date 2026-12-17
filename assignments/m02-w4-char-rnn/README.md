# M2 W4 project: char-RNN, an LSTM from scratch

Karpathy's "The Unreasonable Effectiveness of Recurrent Neural Networks", rebuilt:

1. `lstm_cell`: one LSTM step in NumPy, with PyTorch's gate order (i, f, g, o) so the tests can load
   `torch.nn.LSTMCell` weights and compare outputs to 1e-12.
2. `lstm_forward`: unroll over a sequence (matches `torch.nn.LSTM`).
3. `build_vocab` / `encode` / `decode`: the character vocabulary.
4. `softmax_with_temperature` and `sample_next`: temperature sampling (0 = greedy).

Then train a 2-layer char-LSTM in PyTorch on tiny Shakespeare and sample at temperatures 0.5, 1.0 and 1.5
(target: validation loss below 1.7 nats/char).

Before coding: why does the forget gate's bias often start at 1? What happens to the gradient through
`c` when f ≈ 1?

`pytest -q`. Requirements: `numpy`, `torch` (tests only), `pytest`.
