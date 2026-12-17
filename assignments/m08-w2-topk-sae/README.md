# M8 W2: a TopK sparse autoencoder

The dictionary-learning tool of mechanistic interpretability, as in OpenAI's "Scaling and evaluating sparse
autoencoders" (Gao et al., 2024):

1. `TopKSAE`: encode with TopK + ReLU (L0 is exactly k, so there is no L1 coefficient to tune), decode
   with unit-norm decoder rows, and tie the init (W_enc = W_dec.T).
2. `sae_loss`: normalized MSE, the fraction of variance not explained.
3. `normalize_decoder_` and `remove_parallel_grad_`: keep the decoder rows on the unit sphere.
   Without them, an L1 SAE "wins" by shrinking z and growing W_dec.
4. `DeadLatentTracker`: latents that have not fired for a long window are dead. Count them.

The last test plants 64 known features in 32 dimensions (superposition, about 3 active per sample) and
checks that your SAE finds nearly all of them. Then do the real thing: cache GPT-2 small layer-6 residual
activations, train the SAE, plot L0 vs reconstruction, splice it back in and measure the CE loss, and label 20 features.

`pytest -q`. Requirements: `torch`, `pytest`.
