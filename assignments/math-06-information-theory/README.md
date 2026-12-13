# Math kit 6: information theory

The math block of weeks 8 and 24: a language model's loss is a cross-entropy in nats, its perplexity
is exp(loss), and a better model is a better compressor.

1. `entropy`, `cross_entropy`, `kl` (check H(p, q) = H(p) + KL(p‖q)), `js_divergence` and
   `mutual_information`.
2. `perplexity` and `bits_per_byte`: turn your GPT's loss into numbers you can compare across tokenizers.
3. `huffman_lengths` and `kraft_sum`: the expected code length lands in [H, H + 1).

`pytest -q`. Requirements: `numpy`, `pytest`.
