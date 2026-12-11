/* ML coding drills (timed, from a blank file), practical multi-part coding problems,
 * and ML system-design prompts. A drill's ref is the YouTube ID of the video to re-watch
 * if you get stuck (titles come from library.js). */
window.PLAN = window.PLAN || {};

PLAN.mlDrills = [
  { id: "d-softmax", t: "Softmax + cross-entropy, numerically stable, with backward", min: 10, from: 3, ref: "ISNdQcPhsts",
    spec: "logits (B, V), targets (B,) ints. Return mean CE loss and dlogits. Must not overflow for logits ~1e4. Check dlogits with finite differences.",
    kit: "assignments/m01-w3-logreg-softmax" },
  { id: "d-linreg", t: "Linear/logistic regression with GD (NumPy)", min: 15, from: 3, ref: "n9BaRNWqetE",
    spec: "fit(X, y, lr, steps) → w, b. Logistic version uses sigmoid + BCE. Print loss every 100 steps; it must go down.",
    kit: "assignments/m01-w2-linear-regression" },
  { id: "d-mlp", t: "MLP with manual backprop (NumPy)", min: 25, from: 3, ref: "q8SA3rM6ckI",
    spec: "2-layer MLP, ReLU, softmax-CE. Forward, manual backward, SGD step. Gradient-check one weight matrix.",
    kit: "assignments/m01-exit-mlp" },
  { id: "d-attn", t: "Causal multi-head self-attention (PyTorch)", min: 15, from: 3, ref: "kCc8FmEb1nY",
    spec: "x (B,T,C), n_head. Fused qkv Linear, split heads → (B,H,T,D), scaled scores, causal mask, softmax, merge heads, out proj. Match F.scaled_dot_product_attention(is_causal=True).",
    kit: "assignments/m03-w1-attention-bpe" },
  { id: "d-block", t: "Full transformer block + KV-cache generation", min: 35, from: 3, ref: "Mn_9W1nCFLo",
    spec: "Pre-norm block (RMSNorm → attn → residual → RMSNorm → SwiGLU MLP → residual). generate(idx, max_new) with a KV cache. Cached output must equal uncached output.",
    kit: "assignments/m03-w2-modern-components" },
  { id: "d-bpe", t: "BPE tokenizer train/encode", min: 30, from: 3, ref: "zduSFxRajkE",
    spec: "train(text, vocab_size) on bytes; encode(str) → ids; decode(ids) → str. decode(encode(s)) == s for any unicode s.",
    kit: "assignments/m03-w1-attention-bpe" },
  { id: "d-sampling", t: "Top-k / top-p sampling, beam search", min: 15, from: 3, ref: "Mn_9W1nCFLo",
    spec: "sample(logits, temperature, top_k, top_p, generator). Top-p keeps the smallest set with cumulative prob ≥ p (always ≥ 1 token). Beam search with length penalty.",
    kit: "assignments/m03-w2-modern-components" },
  { id: "d-adam", t: "Adam optimizer from scratch", min: 10, from: 3, ref: "JXQT_vxqwIs",
    spec: "torch.optim.Optimizer subclass with bias correction and decoupled weight decay (AdamW). Match torch.optim.AdamW for 100 steps.",
    kit: "assignments/m02-w3-optimizers" },
  { id: "d-kmeans", t: "k-means, PCA via SVD", min: 15, from: 3, ref: "Nx0lRBaXoz4",
    spec: "kmeans(X, k, iters) with k-means++ init; pca(X, k) via SVD of centered X; explained variance ratio.",
    kit: "assignments/m02-w2-norms-pca" },
  { id: "d-lora", t: "LoRA linear layer", min: 10, from: 5, ref: "PXWYUTMt-AU",
    spec: "LoRALinear(base: nn.Linear, r, alpha). B init zeros, A init kaiming. merge() folds BA·(alpha/r) into weight. Base weights frozen.",
    kit: "assignments/m05-w3-lora" },
  { id: "d-ppo", t: "PPO / GRPO loss given logprobs and rewards", min: 15, from: 5, ref: "qGyFrqc34yc",
    spec: "ppo_clip_loss(logp_new, logp_old, adv, eps); grpo_advantages(rewards (P,G)); grpo_loss with token mask and KL to reference (k3 estimator).",
    kit: "assignments/m06-w2-grpo" },
  { id: "d-dpo", t: "DPO loss", min: 10, from: 5, ref: "hvGa5Mba4c8",
    spec: "dpo_loss(pi_chosen, pi_rejected, ref_chosen, ref_rejected, beta) → loss, chosen_reward, rejected_reward. Inputs are summed sequence log-probs.",
    kit: "assignments/m05-w4-dpo" },
  { id: "d-int8", t: "Int8 quantize/dequantize", min: 10, from: 7, ref: "0VdNflU08yA",
    spec: "absmax (symmetric) and zero-point (asymmetric) int8, per-tensor and per-channel. Report max reconstruction error.",
    kit: "assignments/m07-w3-quantization" },
];

PLAN.practical = [
  { id: "p-kv", t: "In-memory key-value store", min: 90, stages: [
    "Stage 1: set(key, value), get(key), delete(key). get of a missing key returns None.",
    "Stage 2: TTL. set(key, value, ttl=None, now=...) ; get(key, now) returns None after expiry. Time is passed in (testable).",
    "Stage 3: transactions. begin(), commit(), rollback(); nested transactions; rollback undoes only the innermost.",
    "Stage 4: persistence. snapshot to a file and restore; an append-only log replayed on startup.",
  ] },
  { id: "p-bank", t: "Bank / ledger system", min: 90, stages: [
    "Stage 1: create_account(id), deposit(id, amount, ts), transfer(src, dst, amount, ts) → bool. No negative balances.",
    "Stage 2: top_spenders(n): accounts ranked by total outgoing, ties by id.",
    "Stage 3: history(id) and balance_at(id, ts).",
    "Stage 4: scheduled payments with cancel; rollback(ts) restores all balances to time ts.",
  ] },
  { id: "p-lru", t: "LRU / LFU cache", min: 60, stages: [
    "Stage 1: LRU with O(1) get/put (hash map + doubly linked list; don't use OrderedDict first time).",
    "Stage 2: add TTL per entry.",
    "Stage 3: LFU with O(1) operations (frequency buckets), ties broken by recency.",
    "Stage 4: make it thread-safe; discuss lock granularity.",
  ] },
  { id: "p-rate", t: "Rate limiter", min: 60, stages: [
    "Stage 1: fixed-window limiter allow(user, now) for N requests per W seconds.",
    "Stage 2: sliding-window log, then sliding-window counter; compare memory.",
    "Stage 3: token bucket with burst capacity.",
    "Stage 4: per-endpoint config + a global limit; tests for boundary times.",
  ] },
  { id: "p-loader", t: "Data loader with batching/shuffling/sharding + tests", min: 75, stages: [
    "Stage 1: DataLoader(dataset, batch_size, drop_last) iterating batches.",
    "Stage 2: shuffle with a seed; deterministic across runs; new order each epoch.",
    "Stage 3: sharding for world_size/rank: every sample seen exactly once per epoch across ranks; equal batch counts.",
    "Stage 4: prefetch in a background thread; resume mid-epoch from a saved state.",
  ] },
  { id: "p-pandas", t: "pandas data-cleaning task with messy input", min: 60, stages: [
    "Stage 1: load a CSV with mixed date formats, stray whitespace, duplicated rows, 'N/A'/'-'/'' as nulls. Normalise.",
    "Stage 2: fix types (currency strings → float, percentages), dedupe on a business key keeping the latest record.",
    "Stage 3: group-by report (monthly totals per category) + outlier flagging (IQR).",
    "Stage 4: write unit tests for each cleaning function with tiny hand-made frames.",
  ] },
  { id: "p-tok", t: "Tokenizer service", min: 60, stages: [
    "Stage 1: whitespace + punctuation tokenizer with a vocab and <unk>.",
    "Stage 2: BPE merges loaded from a file; encode/decode.",
    "Stage 3: special tokens and a chat template; truncate to max_len keeping the end.",
    "Stage 4: batch encode with padding + attention mask; benchmark.",
  ] },
  { id: "p-sched", t: "Simple job scheduler", min: 75, stages: [
    "Stage 1: submit(job_id, priority, duration); run() executes by priority then FIFO.",
    "Stage 2: dependencies between jobs (DAG); detect cycles.",
    "Stage 3: N workers; simulate time; report makespan.",
    "Stage 4: retries with exponential backoff; cancellation.",
  ] },
  { id: "p-fs", t: "File-system simulator", min: 75, stages: [
    "Stage 1: mkdir -p, write_file, read_file, ls (sorted).",
    "Stage 2: mv and rm -r; error handling for missing paths.",
    "Stage 3: file sizes + du; find by glob pattern.",
    "Stage 4: users and permissions; quota per user.",
  ] },
];

PLAN.sysDesign = {
  framework: ["Requirements (functional, non-functional, scale numbers)", "Data (sources, labels, pipelines, privacy)", "Model (baseline → main model, why)", "Training infra (compute math, parallelism, checkpoints)", "Eval (offline metrics, error bars, online A/B)", "Serving (latency budget, batching, caching, KV cache)", "Monitoring (drift, quality, cost, safety)", "Cost (tokens/sec, $/1M tokens, GPU count)"],
  prompts: [
    "Design an LLM inference service at 10k QPS",
    "Design an RLHF / RL training pipeline",
    "Design an eval platform for a frontier lab",
    "Design a pretraining data pipeline (dedup, filtering, mixing) for 15T tokens",
    "Design RAG at scale (your strength: use Wells Fargo lessons)",
    "Design a content moderation classifier",
    "Design a recommendation feed (Meta)",
    "Design a distributed checkpointing system",
  ],
};

PLAN.star = ["Conflict", "Failure", "Ambiguity", "Impact", "Leadership", "Disagreement with a senior", "Fast learning", "An ethics/safety call"];
