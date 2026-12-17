# Phase 2 kit: theory (weeks 67–71)

| Module | Week | What you implement |
|---|---|---|
| `vc.py` | 67 | dichotomies of positive rays and intervals, the growth function, the VC dimension, Sauer's lemma, the VC bound and LFD's sample-size example (about 29,300 for d = 3). The coin experiment shows Hoeffding holding for one coin and failing for the best of 1000; the VC bound for a 100M-parameter model is vacuous |
| `bounds.py` | 68 | Chebyshev vs Hoeffding sample complexity, the finite-class bound (grows with log M), Rademacher complexity by Monte Carlo for finite classes (with Massart's lemma) and for norm-bounded linear classes (with the analytic bound and its 1/√n rate) |
| `convex.py` | 69 | a PSD test, a numerical Hessian, a second-order convexity check and the Jensen gap, projections onto the simplex and a ball, projected gradient descent, and an LP solved by enumerating vertices |
| `duality.py` | 70 | LP dual variables at a vertex and the duality gap, a KKT residual checker, Newton's method with backtracking, the equality-constrained QP by its KKT system, and a log-barrier solver whose multipliers match the KKT ones. The barrier also solves the week-69 LP: the LP solved a second way |
| `coding.py` | 71 | Huffman codes (within 1 bit of the entropy), exact arithmetic coding driven by a bigram model (within 2 bits of the model's log-loss), BSC capacity, repetition codes, and Hamming(7,4) with syndrome decoding |

`pytest test_vc.py -q` for one module, `pytest -q` for all. Requirements: `numpy`, `pytest`.
