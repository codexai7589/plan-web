"""M4 W1: back-of-the-envelope numbers you must be able to produce on a whiteboard."""


def gpt2_param_count(vocab, max_T, d_model, n_layer, d_ff=None, tied=True):
    """GPT-2 architecture: learned token + position embeddings; per layer: LN1 (weight+bias),
    attention qkv Linear (with bias) + output proj (with bias), LN2, MLP Linear d->d_ff and d_ff->d
    (with biases); final LN; LM head tied to the token embedding unless tied=False (then no bias).
    d_ff defaults to 4 * d_model. -> int."""
    raise NotImplementedError


def train_flops(n_params, n_tokens):
    """Approximate training FLOPs (forward + backward)."""
    raise NotImplementedError


def train_days(n_params, n_tokens, n_gpus, peak_flops_per_gpu, mfu):
    """Wall-clock days given model FLOPs utilization (0..1)."""
    raise NotImplementedError


def kv_cache_bytes(n_layer, n_kv_head, head_dim, seq_len, batch, bytes_per_elem=2):
    raise NotImplementedError


def adam_training_bytes(n_params, mixed_precision=False):
    """Weights + grads + Adam states. fp32: 16 B/param. Mixed (bf16 w+g, fp32 master + m + v): 16 B/param too."""
    raise NotImplementedError


def chinchilla_tokens(n_params, tokens_per_param=20):
    raise NotImplementedError
