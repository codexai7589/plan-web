/* Starter flashcard deck (built-in spaced repetition on the Flashcards page).
 * Add your own cards in the UI; they are saved in your browser and included in Export. */
window.PLAN = window.PLAN || {};

PLAN.cards = [
  /* Math */
  { d: "Math", q: "Shape of (B,T,C) @ (C,H)?", a: "(B,T,H). Matmul contracts the last dim of the left with the second-to-last of the right; leading dims broadcast." },
  { d: "Math", q: "Broadcasting rule", a: "Align shapes from the right; each pair of dims must be equal or one of them 1. Missing leading dims count as 1." },
  { d: "Math", q: "einsum for batched matmul (B,T,C) x (B,C,H)", a: "torch.einsum('btc,bch->bth', a, b)" },
  { d: "Math", q: "∂MSE/∂w for ŷ = Xw + b, L = (1/N)||ŷ − y||²", a: "(2/N)·Xᵀ(ŷ − y). Shapes: (D×N)(N×1) = D×1." },
  { d: "Math", q: "Why is MSE the MLE loss?", a: "With y = f(x) + Gaussian noise, the negative log-likelihood is (1/2σ²)Σ(y − f(x))² + const, so maximizing likelihood = minimizing squared error." },
  { d: "Math", q: "Why lstsq/SVD instead of inv(XᵀX)?", a: "XᵀX squares the condition number and may be singular (collinear features). SVD/QR solve least squares stably and give the minimum-norm solution." },
  { d: "Math", q: "KL(p||q)", a: "Σ p log(p/q) = cross-entropy(p,q) − entropy(p). Non-negative, zero iff p = q, not symmetric." },
  { d: "Math", q: "Log-sum-exp trick", a: "log Σ exp(xᵢ) = m + log Σ exp(xᵢ − m), with m = max(x). Prevents overflow." },
  { d: "Math", q: "Matmul backward: Y = XW", a: "dX = dY·Wᵀ, dW = Xᵀ·dY. Check with shapes: only one arrangement fits." },
  { d: "Math", q: "Finite-difference gradient check", a: "(f(x+h) − f(x−h)) / 2h with h ≈ 1e-5 in float64; compare relative error |a−b|/max(|a|,|b|) < 1e-6." },

  /* DL */
  { d: "DL", q: "∂CE/∂logits for softmax cross-entropy", a: "softmax(logits) − onehot(target) (divide by B for a mean loss). The most important derivation in DL." },
  { d: "DL", q: "Xavier vs Kaiming init", a: "Xavier: Var(w) = 2/(fan_in + fan_out) for tanh/linear. Kaiming: Var(w) = 2/fan_in for ReLU (ReLU halves the variance)." },
  { d: "DL", q: "BatchNorm train vs eval", a: "Train: normalize with batch stats and update running mean/var. Eval: use running stats. Forgetting model.eval() = classic bug." },
  { d: "DL", q: "Why LayerNorm/RMSNorm in transformers, not BatchNorm?", a: "Independent of batch size and sequence padding; works for variable-length autoregressive inference; no running stats." },
  { d: "DL", q: "Why residual connections help", a: "Identity path gives gradients a direct highway (dL/dx = dL/dy·(1 + dF/dx)); makes deep nets trainable and lets blocks learn refinements." },
  { d: "DL", q: "Weight decay vs L2 under Adam", a: "L2 adds λw to the gradient, which Adam then rescales per-parameter. AdamW decays weights directly (decoupled), which is what you want." },
  { d: "DL", q: "Adam memory per parameter (fp32)", a: "4 (param) + 4 (grad) + 4 (m) + 4 (v) = 16 bytes/param. Mixed precision with fp32 master weights: ~16–18 bytes." },
  { d: "DL", q: "Why warmup for Adam?", a: "Early second-moment estimates are noisy (few samples), so effective step sizes are unreliable; warmup keeps early updates small until v stabilizes." },
  { d: "DL", q: "Overfit a single batch: why?", a: "Fastest bug detector. If loss won't go ~0 on one batch, the model/loss/optimizer wiring is broken." },
  { d: "DL", q: "Loss is NaN after a few steps: 3 causes", a: "LR too high / no warmup; numerically unstable op (log(0), naive softmax, fp16 overflow); bad data (inf/NaN, label out of range). Fixes: lower LR + warmup + clipping, stable ops/bf16, assert on data." },

  /* Transformers */
  { d: "Transformers", q: "Why divide attention scores by √d?", a: "q·k has variance d if q,k entries have unit variance. Dividing by √d keeps logits O(1) so softmax doesn't saturate and gradients don't vanish." },
  { d: "Transformers", q: "Attention complexity", a: "O(T²·d) compute and O(T²) memory for the score matrix (FlashAttention removes the O(T²) memory, not the compute)." },
  { d: "Transformers", q: "RoPE key property", a: "Rotating q at position m and k at position n makes q·k depend only on (m − n): relative position for free, no learned params." },
  { d: "Transformers", q: "KV cache size formula", a: "2 (K and V) × n_layers × n_kv_heads × head_dim × seq_len × batch × bytes_per_elem." },
  { d: "Transformers", q: "GQA saves what?", a: "KV-cache memory and bandwidth: n_kv_heads < n_heads, so K/V are shared across query groups (MQA: 1 KV head)." },
  { d: "Transformers", q: "SwiGLU MLP", a: "W2(SiLU(W1 x) ⊙ W3 x). Hidden size usually 8/3·d (rounded) so param count matches a 4d GELU MLP." },
  { d: "Transformers", q: "Top-p (nucleus) sampling", a: "Sort probs descending, keep the smallest prefix with cumulative ≥ p (always keep ≥1), renormalize, sample." },
  { d: "Transformers", q: "Pre-norm vs post-norm", a: "Pre-norm: x + F(Norm(x)); stable at depth, trains without careful warmup. Post-norm: Norm(x + F(x)); original Transformer, needs warmup, can be better when it trains." },

  /* Systems */
  { d: "Systems", q: "Training FLOPs rule", a: "≈ 6·N·D (2ND forward + 4ND backward), N = params, D = tokens." },
  { d: "Systems", q: "MFU", a: "Model FLOPs Utilization = (6·N·tokens/sec) / peak hardware FLOPs. 40–50% is good for dense LLM training." },
  { d: "Systems", q: "Chinchilla rule of thumb", a: "Compute-optimal ≈ 20 tokens per parameter; params and tokens scale roughly equally with compute." },
  { d: "Systems", q: "ZeRO stages", a: "1: shard optimizer states. 2: + gradients. 3: + parameters (= FSDP full shard). Memory per GPU falls ~linearly with world size." },
  { d: "Systems", q: "Ring all-reduce cost", a: "Each GPU sends/receives 2·(N−1)/N · data: reduce-scatter then all-gather. Bandwidth-optimal, independent of N for large N." },
  { d: "Systems", q: "Roofline model", a: "Attainable FLOPs = min(peak FLOPs, bandwidth × arithmetic intensity). Low intensity (FLOPs/byte) → memory-bound." },
  { d: "Systems", q: "Why FlashAttention is faster despite more FLOPs", a: "It is memory-bound work: tiling + online softmax keeps blocks in SRAM and never writes the T×T matrix to HBM; it recomputes in backward instead of storing." },
  { d: "Systems", q: "Online softmax", a: "Keep running max m and running sum l; on a new block: m' = max(m, m_blk), l' = l·e^(m−m') + Σ e^(x−m'); rescale the output accumulator the same way." },
  { d: "Systems", q: "Speculative decoding acceptance", a: "Accept draft token x with prob min(1, p_target(x)/p_draft(x)); on reject sample from norm(max(0, p_target − p_draft)). Output distribution equals the target's exactly." },
  { d: "Systems", q: "MoE load-balancing loss (Switch)", a: "α·E·Σᵢ fᵢ·Pᵢ, fᵢ = fraction of tokens routed to expert i, Pᵢ = mean router prob for i. Minimized by uniform routing." },

  /* RL */
  { d: "RL", q: "Policy gradient theorem (REINFORCE)", a: "∇J = E[Σₜ ∇log π(aₜ|sₜ)·Gₜ]. Log-derivative trick: ∇p = p∇log p. Subtracting a baseline b(s) keeps it unbiased and lowers variance." },
  { d: "RL", q: "GAE", a: "Âₜ = Σₗ (γλ)ˡ δₜ₊ₗ, δₜ = rₜ + γV(sₜ₊₁) − V(sₜ). λ=0: TD (low variance, biased); λ=1: Monte Carlo (unbiased, high variance)." },
  { d: "RL", q: "PPO clipped objective", a: "E[min(rₜÂₜ, clip(rₜ, 1−ε, 1+ε)Âₜ)], rₜ = π/π_old. Clipping removes the incentive to move the ratio far from 1 in one update." },
  { d: "RL", q: "DPO loss", a: "−log σ(β[(log πθ(y_w) − log π_ref(y_w)) − (log πθ(y_l) − log π_ref(y_l))]). Implicit reward r = β log(πθ/π_ref)." },
  { d: "RL", q: "Bradley–Terry", a: "P(y_w ≻ y_l) = σ(r(y_w) − r(y_l)). Reward-model loss = −log σ(r_w − r_l)." },
  { d: "RL", q: "GRPO advantage", a: "For G samples of one prompt: Âᵢ = (rᵢ − mean(r)) / std(r), shared by all tokens of sample i. No value model. Dr. GRPO drops the std and length normalization (bias)." },
  { d: "RL", q: "PPO-RLHF needs which 4 models?", a: "Policy, reference (for KL), reward model, value model (critic). GRPO drops the value model." },
  { d: "RL", q: "Reward hacking: example + fix", a: "Policy exploits format reward (e.g. emits answer tags with garbage). Fix: stricter verifier, reward only exact answers, penalize length, inspect samples every N steps." },
  { d: "RL", q: "k3 KL estimator (used in GRPO)", a: "KL ≈ r − log r − 1 with r = π_ref/πθ per token: unbiased, always ≥ 0, low variance." },

  /* Evals / interp */
  { d: "Evals", q: "95% CI for accuracy on n questions", a: "p ± 1.96·√(p(1−p)/n). For model comparisons use paired differences on the same questions (smaller SE)." },
  { d: "Evals", q: "Contamination check", a: "n-gram overlap between eval items and training data; compare perplexity on original vs paraphrased items; canary strings." },
  { d: "Interp", q: "Activation patching", a: "Run clean and corrupted inputs; copy one activation from clean into the corrupted run; measure how much of the clean behavior is restored → causal importance." },
  { d: "Interp", q: "Induction head", a: "Pattern [A][B] … [A] → predict [B]. A previous-token head + a head that attends to the token after the previous occurrence of the current token." },
  { d: "Interp", q: "Why SAEs?", a: "Superposition: models store more features than dimensions. A wide, sparse autoencoder on activations recovers more monosemantic features." },
  { d: "Interp", q: "Dead latents in SAEs", a: "Latents that never fire. Fix: resampling, TopK activation, auxiliary loss, better init." },
];
