# M5 W4: reward models + DPO

Derive DPO from the KL-regularized RLHF objective on paper first. Then:

- `sequence_logprob`: sum of per-token log-probs of the labels under the logits, masked
- `bradley_terry_loss`: reward-model loss
- `dpo_loss`: returns the loss and the implicit rewards beta * (log pi - log pi_ref)

Tests use hand-computed numbers. Then train SFT -> DPO on Qwen 0.5B (assignment page).
Requirements: `torch`, `pytest`.
