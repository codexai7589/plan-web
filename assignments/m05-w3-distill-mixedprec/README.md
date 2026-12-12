# M5 W3 applied track: distillation, mixed precision, pruning

Small models are mostly made from big ones. This kit covers the three tools for that, in PyTorch:

1. **Distillation**: `kd_loss` (Hinton's soft targets with the T² factor; the tests show what T² is
   for), `seq_kd_loss` (token-level KD for LMs, masked to response tokens), `feature_loss` (FitNets hints).
2. **Number formats**: `fp16_range` worked out from the bit layout, and `round_to_bf16` written with
   integer bit operations (round to nearest, ties to even) that must match PyTorch bit for bit.
   Understand why bf16 needs no loss scaling and fp16 does.
3. **`DynamicLossScaler`**: the logic inside `GradScaler`. Scale up the loss, unscale the gradients,
   skip the step on overflow, back off, grow again after N clean steps.
4. **Pruning**: unstructured `magnitude_mask`, structured `row_l1_mask` (it really shrinks the matmul),
   and `two_four_mask`, the 2:4 pattern that sparse tensor cores accelerate.

Then distill: SFT your small GPT on (a) the data alone, (b) your M5 W3 LoRA model's soft labels at
T = 1, 2, 4, and (c) its sampled outputs (sequence-level KD). Compare validation loss and win rate
judged by the bigger model. Train one run in fp16 with and without the loss scaler, and log how many
steps get skipped. Prune 50% unstructured vs 2:4 and measure the perplexity hit before and after a short fine-tune.

Read alongside: Hinton et al. 2015 (distillation), Micikevicius et al. 2017 (mixed-precision training),
Kalamkar et al. 2019 (bfloat16), Han et al. 2015 (pruning), Mishra et al. 2021 (2:4 sparsity on Ampere).

`pytest -q`. Requirements: `torch`, `pytest`.
