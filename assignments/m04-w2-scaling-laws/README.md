# M4 W2: scaling laws (Chinchilla, mini)

The math behind "how big a model for this much compute?":

1. `train_flops`: C ≈ 6·N·D (and why 6: 2 forward + 4 backward FLOPs per parameter per token).
2. `fit_power_law`: a straight line in log-log space.
3. `chinchilla_loss`: the paper's fitted L(N, D) = E + A/N^α + B/D^β.
4. `compute_optimal` and `optimal_exponents`: minimise L subject to 6ND = C in closed form. Derive it on
   paper first (substitute D = C/6N, set dL/dN = 0).
5. `isoflop_minimum`: the vertex of a parabola in log N, the way the paper reads its IsoFLOP curves.

The tests use numbers from the Chinchilla and GPT-3 papers. Then run your own sweep for the project:
5 model sizes × 3–4 compute budgets, and compare your exponent with ≈ 0.5.

Before coding: with these constants, should a 10× bigger budget go mostly into parameters or into tokens?

`pytest -q`. Requirements: `numpy`, `pytest`.
