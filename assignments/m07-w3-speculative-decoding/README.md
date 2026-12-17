# M7 W3: speculative decoding, provably exact

A small draft model guesses k tokens; the big target model checks all of them in one forward pass.
The accept/resample rule makes the output distribution exactly the target's, so the speedup is free.

1. `acceptance_rate` and `residual`: α = Σ min(p, q), and the distribution max(0, p − q) / (1 − α).
   One test checks the identity min(p, q) + (1 − α)·residual = p. That identity is the whole proof.
2. `speculative_step`: draft, verify, accept with probability min(1, p/q), resample from the residual at the
   first rejection, and add a bonus token when all k are accepted.
3. `generate`: repeat steps. The tests sample 20,000 times and compare the first-token and two-token
   distributions with the target, including a token the draft never proposes.
4. `speculative_greedy`: the greedy version. Its output must equal target greedy decoding (the
   assignment's acceptance check).
5. `expected_tokens_per_step`: (1 − α^(k+1)) / (1 − α). The tests measure it.

Read Leviathan et al. 2023 ("Fast Inference from Transformers via Speculative Decoding"), Section 3 and
Appendix A. Then use your small GPT as the draft and the 124M as the target and fill in the
acceptance-rate and speedup table for k = 1…8.

`pytest -q`. Requirements: `numpy`, `pytest`.
