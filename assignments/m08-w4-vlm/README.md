# M8 W4 applied track: vision-language models

You built CLIP and DDPM last week. This kit covers the pieces that connect a vision encoder to an LLM
(LLaVA-style), and the two generative tricks multimodal interviews ask about:

1. `patchify`: the tests prove that ViT's patch embedding *is* a strided convolution.
2. `sincos_2d` + `PatchEmbed`: fixed 2-D positions (row block + column block), plus a [CLS] token.
3. `Projector`: LLaVA-1.5's two-layer MLP. Stage 1 trains only this on caption data; stage 2 also
   trains the LLM on instruction data.
4. `splice_image`: replace the `<image>` placeholder with N visual tokens, and never put image
   positions in the loss.
5. `assistant_labels` + `lm_loss`: train on the answer, not on the prompt. Without the mask, the
   model spends capacity learning to predict the user's words.
6. `VectorQuantizer`: VQ-VAE with the codebook loss, the commitment loss and the straight-through
   estimator. The tests check every gradient by hand. Discrete image tokens are how some models
   *generate* images with a language model.
7. `cfg` + `drop_condition`: classifier-free guidance, the inference rule plus the training trick that
   makes it possible.

Then build a tiny VLM: a frozen CLIP ViT-B/16 (or your M8 W3 encoder), your projector, and a small
instruct LLM (Qwen-0.5B). Run stage 1 on 50K caption pairs and stage 2 on a small instruction set
(e.g. LLaVA-Instruct subset). Evaluate on 100 VQA questions. Explain what AnyRes tiling, Q-Former
and Perceiver resamplers change, and how you would measure object hallucination (POPE).

Read alongside: Dosovitskiy et al. 2020 (ViT), Liu et al. 2023 (LLaVA) and 2024 (LLaVA-1.5), van den Oord
et al. 2017 (VQ-VAE), Ho & Salimans 2022 (classifier-free guidance), Li et al. 2023 (POPE).

`pytest -q`. Requirements: `torch`, `pytest`.
