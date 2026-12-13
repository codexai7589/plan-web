# M3 W3: positional encodings, side by side

You built your first GPT with one positional encoding. Here you code all of them in one small model and
measure the difference: learned (GPT-2), sinusoidal (the original transformer), RoPE (Llama, Mistral, Qwen),
ALiBi (BLOOM, MPT) and none at all. Then you stretch RoPE past its training length without retraining.

## Why position needs help

Attention is a weighted average over a set: shuffle the keys and values and every output stays the same.
The causal mask leaks a little order, but the model still cannot tell "dog bites man" from "man bites dog"
by much. There are two families of fixes:

| family | where the position enters | examples | extra parameters | runs past the training length? |
|---|---|---|---|---|
| absolute | added to the token embedding, once, at the input | learned, sinusoidal | learned: `max_T × dim`; sinusoidal: none | learned: no; sinusoidal: yes, but poorly |
| relative | inside every attention layer, on the scores | RoPE, ALiBi | none | yes; ALiBi degrades gracefully, RoPE needs scaling |

## What to code, in order (`pe.py`)

1. **`sinusoidal_table`**: `PE[p, 2i] = sin(p · w_i)`, `PE[p, 2i+1] = cos(p · w_i)`, `w_i = 10000^(−2i/dim)`.
   Worked example: dim 4, p = 3 gives `[sin 3, cos 3, sin 0.03, cos 0.03]`. The test checks that
   `PE[p] · PE[p+k]` depends only on k: the dot product is `Σ cos(k · w_i)`.
2. **`LearnedPE.forward`**: an `nn.Embedding(max_T, dim)` lookup. It must raise `ValueError` past `max_T`:
   there is no row for position 300 if you trained at 256.
3. **`rope_cache`** and **`apply_rope`**: treat each pair `(x[2i], x[2i+1])` as a 2-D point and rotate it by
   the angle `p · θ_i`, with `θ_i = 10000^(−2i/D)`:
   `(a, b) → (a cos − b sin, a sin + b cos)`. Rotate q and k, never v. Because rotations compose,
   `R(m)q · R(n)k = q · R(n − m)k`: the score sees only the distance. The tests check this, that the norm is
   kept, that position 0 is the identity, and that it equals multiplying the complex number `a + ib` by `e^{i p θ}`.
4. **`ntk_base`** and the `scale` argument of `rope_cache`: two ways to run a RoPE model at a longer context.
   Position interpolation divides every position by `scale` (all pairs slow down equally, so neighbouring
   tokens get squeezed). The NTK-aware base `10000 · scale^(D/(D−2))` leaves the fastest pair alone and
   slows the slowest one by exactly `scale`.
5. **`alibi_slopes`** and **`alibi_bias`**: no embedding at all. Head h adds `−m_h · (i − j)` to the score of
   query i and key j, with slopes `m_h = 2^(−8h/H)` (8 heads: 1/2, 1/4, …, 1/256). Steep heads look locally,
   shallow heads look far. For a head count that is not a power of two, the paper's rule is in the docstring.
6. **`Attention.forward`**: split into heads; RoPE rotates q and k; ALiBi passes the bias as `attn_mask` to
   `F.scaled_dot_product_attention`; everything else uses `is_causal=True`.
7. **`TinyGPT.forward`**: add the learned or sinusoidal table to the token embeddings, or build the RoPE cache or
   the ALiBi bias for the current length and pass it to every block.

`pytest -q` (26 tests). One of them is a surprise worth thinking about: feed the same token ten times and
RoPE and ALiBi give ten identical outputs, exactly like "no positions". Why? (Hint: what do they change, the
values or the weights of the average?)

## The shoot-out (`train_compare.py`)

```
python train_compare.py                       # tiny Shakespeare, context 256, five variants
python train_compare.py --steps 300 --dim 64  # quick smoke run
```

It trains the five variants on the same data, seed and budget, evaluates each at 256, 512 and 1024 tokens
and prints a table, then plots the loss by position at 1024 (`loss_by_position.png`, needs matplotlib). Two
extra rows evaluate the RoPE model with position interpolation and with the NTK base, with no retraining.

Write three sentences under your table:
- Which variant is best at the training length, and is the gap bigger than the seed-to-seed noise? (rerun one
  variant with `--seed 1` to find out)
- What happens to each variant's loss after position 256 in the plot, and why ALiBi and RoPE behave differently there
- Which of PI and NTK recovered more, and what it costs at the training length

## Watch and read alongside

- Week 15's videos: sinusoidal encodings (Vizuara), ALiBi (Yannic Kilcher), RoPE from 2-D rotations (Jia-Bin Huang),
  LLaMA explained and LLaMA 2 in code (Umar Jamil)
- Su et al. 2021 (RoFormer, RoPE), Press et al. 2021 (ALiBi: Train Short, Test Long), Chen et al. 2023 (position
  interpolation), bloc97 2023 (NTK-aware scaled RoPE), Peng et al. 2023 (YaRN) for Level 3

Requirements: `torch`, `pytest`; `matplotlib` for the plot.
