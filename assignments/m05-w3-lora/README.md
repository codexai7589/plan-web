# M5 W3: LoRA from scratch

`LoRALinear` wraps a frozen `nn.Linear`: y = base(x) + (x A^T B^T) * (alpha / r).
A (r, in) gets Kaiming-uniform init, B (out, r) starts at zero, so the wrapped layer equals the base
layer at step 0. `merge()` folds the update into the base weight for inference; `unmerge()` undoes it.

`pytest -q`. Then inject it into Qwen 0.5B's attention projections and run SFT (see the assignment page).
Requirements: `torch`, `pytest`.
