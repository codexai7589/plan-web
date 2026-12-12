# M4 W4 applied track: long context

"How do you take a 4K model to 128K?" covers a family of tricks, each a few lines of PyTorch:

1. **ALiBi**: `alibi_slopes`, `alibi_bias`. There are no position embeddings; a per-head linear distance
   penalty does the job. Checked against `scaled_dot_product_attention`.
2. **Masks**: `sliding_window_mask` (Mistral) and `sink_mask` (StreamingLLM). The first tokens soak up
   attention mass, so keep them along with the window. The tests check that a token outside the
   window really cannot influence the query.
3. **RoPE scaling**: position interpolation, the NTK-aware base (the fastest dimension unchanged, the
   slowest divided by the scale), and YaRN's "NTK-by-parts" ramp with its attention temperature.
4. **Multi-head latent attention** (DeepSeek-V2/V3): cache one `d_c` latent per token, 8× less than
   a full KV cache in the tests. `forward_absorbed` folds `W_uk` into the query and applies `W_uv`
   after mixing, so decoding never builds per-head keys, and its output matches the naive version.

Then put it in your GPT: train with ALiBi vs RoPE at context 256, evaluate perplexity at 256, 512 and
1024 (length extrapolation), and fine-tune the RoPE model for 200 steps with position interpolation
vs YaRN at 1024. Compute the KV-cache size of a 70B-class model at 128K context with MHA, GQA-8 and MLA.

Read alongside: Press et al. 2021 (ALiBi), Xiao et al. 2023 (StreamingLLM / attention sinks), Chen et al.
2023 (position interpolation), Peng et al. 2023 (YaRN), DeepSeek-AI 2024 (DeepSeek-V2, the MLA section).

`pytest -q`. Requirements: `torch`, `pytest`.
