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

  /* Applied track and interview topic map (appended last: card ids are their positions) */
  /* RAG */
  { d: "RAG", q: "Chunking: size, overlap, stride", a: "stride = size − overlap. Windows start at 0, stride, 2·stride, …; keep a final window so the tail is never dropped. Overlap protects facts that straddle a boundary; too much overlap duplicates hits and inflates the index." },
  { d: "RAG", q: "BM25 score", a: "Σ over query terms of IDF(t) · tf·(k1+1) / (tf + k1·(1 − b + b·|d|/avgdl)). k1 ≈ 1.2–2 saturates term frequency; b ≈ 0.75 normalizes document length. IDF = ln((N − n + 0.5)/(n + 0.5) + 1)." },
  { d: "RAG", q: "Reciprocal rank fusion", a: "score(d) = Σ over lists of 1/(k + rank(d)), k ≈ 60. Uses ranks only, so BM25 and cosine scores can be fused without calibrating them." },
  { d: "RAG", q: "Bi-encoder vs cross-encoder", a: "Bi-encoder: query and document embedded separately → precomputed vectors, ANN search, fast, less accurate. Cross-encoder: reads the (query, document) pair jointly → accurate, too slow for the whole corpus. Retrieve ~100 with bi-encoder + BM25, rerank with the cross-encoder." },
  { d: "RAG", q: "Maximal marginal relevance (MMR)", a: "Greedy: pick argmax λ·sim(q, d) − (1 − λ)·max over selected s of sim(d, s). λ = 1 is pure relevance; lower λ adds diversity (fewer near-duplicate chunks)." },
  { d: "RAG", q: "recall@k vs MRR vs nDCG@k", a: "recall@k: share of relevant items in the top k. MRR: mean of 1/rank of the first relevant hit. nDCG@k: graded gains discounted by log2(rank + 1), divided by the ideal ordering's value." },
  { d: "RAG", q: "Four common RAG eval metrics", a: "Context precision (retrieved chunks that are relevant), context recall (needed facts that were retrieved), faithfulness (answer claims supported by the context), answer relevance. Fix retrieval first: generation can't use what wasn't retrieved." },
  { d: "RAG", q: "Why RAG still hallucinates, and fixes", a: "Missing or wrong chunks, conflicting sources, the model ignoring context (lost in the middle), multi-hop questions. Fixes: better retrieval + rerank, evidence-only prompts with citations, claim-level verification, decomposing multi-hop questions, key chunks first or last." },
  { d: "RAG", q: "HNSW in one breath", a: "A multi-layer proximity graph: sparse upper layers for long jumps, all points in the bottom layer. Greedy search from the top entry point, layer by layer. efSearch = candidate list size (recall ↑, latency ↑); M = links per node (memory ↑)." },
  { d: "RAG", q: "IVF and product quantization", a: "IVF: k-means into nlist cells; search only the nprobe nearest cells. PQ: split each vector into m subvectors, store the id of the nearest of 256 centroids for each → m bytes per vector; distances from per-query lookup tables (ADC)." },
  { d: "RAG", q: "Memory for 1B vectors of 768 dims", a: "float32 ≈ 3.1 TB; int8 ≈ 768 GB; PQ with 64 sub-quantizers ≈ 64 GB. Add index overhead: HNSW layer-0 links ≈ 2·M·4 bytes per vector, plus ids." },
  { d: "RAG", q: "GraphRAG vs vector RAG", a: "GraphRAG extracts entities and relations, clusters them into communities and pre-summarizes each. It answers global questions (\"main themes across all reports?\") that top-k chunk retrieval misses; indexing is expensive and harder to keep fresh." },

  /* Agents */
  { d: "Agents", q: "The ReAct loop", a: "Repeat: the model writes a thought and an action (tool + arguments) → the runtime executes it → the observation is appended → until the model gives a final answer. The runtime, not the model, owns step limits, validation and error handling." },
  { d: "Agents", q: "How should an agent loop stop?", a: "An explicit finish action, plus guards: max steps, max consecutive errors, repeated identical tool calls, a token or time budget. On a guard, return a partial result with the reason, or escalate to a human." },
  { d: "Agents", q: "Tool-call validation", a: "Check arguments against the tool's JSON schema before executing (types, required fields, enums, ranges). On failure, return the error as an observation so the model can correct itself, and count it against an error budget." },
  { d: "Agents", q: "Agent memory types", a: "Short-term: the context window (recent turns, scratchpad). Episodic: past interactions, retrieved by similarity and recency. Semantic: distilled facts and preferences. Procedural: instructions and skills. Long chats: summarize old turns, keep the last N verbatim." },
  { d: "Agents", q: "Parallel fan-out in a state graph", a: "Branches that write the same state key need a reducer (e.g. list append) so updates merge instead of overwriting. The join runs after every branch of the step has finished. Don't mutate shared state in place." },
  { d: "Agents", q: "Checkpointing and human-in-the-loop", a: "Save graph state after each step under a thread id; interrupt before a sensitive node; a person inspects or edits the state; resume from the checkpoint. The same mechanism gives replay and crash recovery." },
  { d: "Agents", q: "pass@k vs pass^k", a: "pass@k: chance at least one of k attempts succeeds (capability). pass^k: chance all k succeed (reliability). Unbiased pass@k from n samples with c correct: 1 − C(n−c, k)/C(n, k)." },
  { d: "Agents", q: "When not to build an agent", a: "When the steps are known in advance (use a fixed workflow), when latency or cost budgets are tight, when mistakes are expensive and can't be caught, or when one well-prompted call does the job." },
  { d: "Agents", q: "What MCP standardizes", a: "The Model Context Protocol is a client–server protocol for exposing tools, resources and prompts to model applications. It removes integration plumbing; permissions, safety and tool quality are still your job." },

  /* Serving */
  { d: "Serving", q: "TTFT vs TPOT", a: "Time to first token = queueing + prefill (compute-bound, grows with prompt length). Time per output token = one decode step (memory-bandwidth bound, grows with batch and context). Users feel TTFT; throughput comes from TPOT × batch size." },
  { d: "Serving", q: "Continuous batching", a: "Schedule per iteration: finished sequences leave and new ones join the running batch at every decode step, instead of waiting for the whole batch to finish. Keeps the GPU busy despite different output lengths." },
  { d: "Serving", q: "PagedAttention", a: "The KV cache lives in fixed-size blocks with a block table per sequence, like virtual-memory pages. No fragmentation from reserving max-length buffers, and sequences can share prefix blocks (copy-on-write)." },
  { d: "Serving", q: "Prefill/decode disaggregation", a: "Separate GPU pools for prefill and decode, with the KV cache transferred between them. Prefill bursts stop stalling decode (steadier TPOT) and each pool is sized for its own bottleneck. The cost is KV transfer bandwidth." },
  { d: "Serving", q: "Why speculative sampling is lossless", a: "A draft proposes k tokens; the target scores them in one pass. Accept token x with probability min(1, p(x)/q(x)); on rejection, sample from normalize(max(0, p − q)). The output distribution is exactly the target's p." },
  { d: "Serving", q: "LRU cache in O(1)", a: "Hash map from key to a node in a doubly linked list ordered by recency. get: move the node to the front. put: update and move, or insert at the front; when over capacity, evict the tail. A new key must evict when the cache is full." },
  { d: "Serving", q: "Token bucket", a: "Tokens refill at rate r up to capacity C; a request costing c passes if tokens ≥ c (then subtract c). C sets the burst you allow, r the sustained rate." },
  { d: "Serving", q: "Retries: backoff and jitter", a: "Wait base·2^attempt (capped) with random jitter so clients don't retry in lockstep. Retry only idempotent calls and retryable errors; add a circuit breaker for outages." },
  { d: "Serving", q: "Model cascade (FrugalGPT)", a: "The cheap model answers; if its calibrated confidence ≥ t, return it, else escalate. Expected cost = c_small + P(escalate)·c_big. The hard part is a confidence signal that actually predicts correctness." },
  { d: "Serving", q: "Semantic cache", a: "Embed the query; if the nearest cached query has cosine ≥ threshold, return its answer. Big wins on repetitive traffic; a loose threshold serves wrong answers. Scope entries by tenant and expire them with a TTL." },

  /* MLOps */
  { d: "MLOps", q: "Population stability index (PSI)", a: "Σ over bins of (a − e)·ln(a/e), with a and e the actual and expected bin fractions (eps for empty bins). < 0.1 stable, 0.1–0.2 moderate, > 0.2 significant shift." },
  { d: "MLOps", q: "KS test for drift", a: "D = max over x of |F_ref(x) − F_cur(x)| between empirical CDFs. Non-parametric, one continuous feature at a time. With huge samples tiny shifts become 'significant', so look at the effect size too." },
  { d: "MLOps", q: "Data drift vs concept drift vs label shift", a: "Data (covariate) drift: P(x) changes. Concept drift: P(y|x) changes, same inputs with new right answers. Label shift: P(y) changes. Monitor inputs, predictions and delayed labels separately." },
  { d: "MLOps", q: "Expected calibration error and temperature scaling", a: "Bin predictions by confidence; ECE = Σ over bins of (n_b/N)·|accuracy_b − confidence_b|. Temperature scaling divides logits by one T fitted on validation NLL: better calibration, same argmax accuracy." },
  { d: "MLOps", q: "Shadow vs canary vs blue-green vs A/B", a: "Shadow: the new model sees a copy of traffic, its outputs aren't served. Canary: a small share of real traffic, watched, then ramped. Blue-green: two full environments, switch at once, instant rollback. A/B: randomized split to measure impact." },
  { d: "MLOps", q: "Two-proportion z-test and sample size", a: "p̂ = (x1 + x2)/(n1 + n2); z = (p̂1 − p̂2)/√(p̂(1 − p̂)(1/n1 + 1/n2)). n per arm ≈ (z_α/2·√(2p̄q̄) + z_β·√(p1q1 + p2q2))² / (p1 − p2)²: 10% vs 11% needs ~15k per arm." },
  { d: "MLOps", q: "Train/serve skew", a: "Features computed differently offline and online (different code, timing, or future data leaking into training). Prevent it with one feature definition (feature store), point-in-time joins for training sets, and logging the features actually served." },
  { d: "MLOps", q: "Accuracy dropped overnight: first checks", a: "1) Did anything ship (model, features, upstream data, prompt)? 2) Pipeline health: nulls, schema, volume. 3) Input drift by feature and segment. 4) Label problems. If a deploy lines up with the drop, roll back first, then find the root cause." },

  /* Classical ML */
  { d: "Classical ML", q: "Gini vs entropy", a: "Gini = 1 − Σ p_k²; entropy = −Σ p_k·log2 p_k. Both are 0 for a pure node and largest for a uniform one. A split maximizes the weighted impurity decrease; Gini is cheaper and usually picks the same splits." },
  { d: "Classical ML", q: "Bagging vs boosting", a: "Bagging (random forest): independent deep trees on bootstrap samples with feature subsampling, averaged → lowers variance. Boosting: shallow trees added in sequence, each fitting the current errors → lowers bias; needs a learning rate and early stopping." },
  { d: "Classical ML", q: "Gradient boosting with squared loss", a: "F₀ = mean(y). Each round: residuals r = y − F; fit a small tree h to r; F ← F + η·h. For other losses, fit the negative gradient of the loss instead of the residual." },
  { d: "Classical ML", q: "ROC-AUC as a probability", a: "AUC = P(score of a random positive > score of a random negative), ties count ½; computed with the rank-sum (Mann–Whitney) formula. It ignores class balance, so it can look great while precision is terrible." },
  { d: "Classical ML", q: "PR-AUC vs ROC-AUC", a: "With rare positives, a tiny false-positive rate is still many false positives: ROC looks great while precision is low. The precision-recall curve (average precision) shows it; report PR-AUC on imbalanced data, against the base rate." },
  { d: "Classical ML", q: "Handling class imbalance", a: "Pick the right metric first (PR-AUC, recall at a fixed precision). Then: class weights, resampling (undersample the majority, SMOTE the minority, training folds only), threshold tuning on validation, or an anomaly-detection framing for extreme rarity." },
  { d: "Classical ML", q: "SMOTE", a: "For a minority sample x, pick one of its k nearest minority neighbors n and create x + λ·(n − x), λ ~ U(0, 1). Apply it only inside the training fold, after the split (otherwise it leaks)." },
  { d: "Classical ML", q: "Bias–variance trade-off", a: "Expected error = bias² + variance + noise. High bias underfits (training error high). High variance overfits (big train–validation gap). More data and regularization cut variance; more capacity cuts bias." },
  { d: "Classical ML", q: "Welch's t-test vs chi-square vs z-test", a: "Welch t: two means without assuming equal variances (a continuous metric such as latency). Chi-square of independence: counts in a contingency table (clicked × variant). z-test: proportions with large n." },
  { d: "Classical ML", q: "SVM in one breath", a: "Maximize the margin between classes; only the support vectors define the boundary. C trades margin width against training errors (soft margin). Kernels (RBF with γ) give non-linear boundaries through inner products in a feature space." },

  /* Multimodal and vision */
  { d: "Multimodal", q: "ViT patch embedding", a: "Split the image into P×P patches, flatten and project each (a conv with kernel = stride = P), add position embeddings and a [CLS] token. 224×224 with P = 16 → 196 tokens; cost grows quadratically with resolution." },
  { d: "Multimodal", q: "CLIP loss", a: "N image–text pairs; L2-normalize, logits = (img·txtᵀ)/τ; symmetric cross-entropy with the diagonal as targets (image→text and text→image). τ is learned; a small τ sharpens the softmax." },
  { d: "Multimodal", q: "LLaVA architecture and training", a: "Frozen CLIP ViT → MLP projector → visual tokens spliced into the LLM input in place of an <image> placeholder. Stage 1: train only the projector on captions. Stage 2: instruction-tune the projector and the LLM." },
  { d: "Multimodal", q: "Why mask the loss in VLM or chat SFT?", a: "Only assistant tokens are targets (labels = −100 elsewhere). Otherwise the model learns to predict user turns and image placeholders, which wastes capacity and hurts instruction following." },
  { d: "Multimodal", q: "Flamingo vs Q-Former vs LLaVA", a: "Flamingo: a frozen LM with gated cross-attention layers (tanh gate starting at 0) reading Perceiver-resampled visual features. BLIP-2's Q-Former: learned queries extract a fixed number of visual tokens. LLaVA: an MLP projection, image tokens go straight into the sequence." },
  { d: "Multimodal", q: "Classifier-free guidance", a: "Train with the condition dropped some of the time. At sampling: ε̂ = ε(x, ∅) + w·(ε(x, c) − ε(x, ∅)). w > 1 trades diversity for prompt adherence." },
  { d: "Multimodal", q: "VQ-VAE quantizer", a: "The encoder output z_e is replaced by its nearest codebook vector z_q; the straight-through estimator copies gradients from z_q to z_e. Loss = reconstruction + ||sg[z_e] − e||² + β·||z_e − sg[e]||² (codebook + commitment)." },
  { d: "Multimodal", q: "Non-maximum suppression", a: "Sort boxes by score; keep the best, drop the remaining boxes with IoU > threshold against it; repeat, per class. Fails on crowded scenes where real objects overlap; DETR's set prediction needs no NMS." },
  { d: "Multimodal", q: "mAP@0.5", a: "Per class: sort detections by score; a detection is a TP if IoU ≥ 0.5 with a ground truth not yet matched. Build the precision-recall curve, take its monotone envelope, integrate (AP). Average over classes; COCO also averages IoU 0.5:0.95." },
  { d: "Multimodal", q: "VLM hallucination: measure and reduce", a: "Measure with POPE (yes/no object probes) or CHAIR (mentioned objects that aren't in the image). Reduce with better grounded data, more visual tokens or resolution, negative examples, and preference tuning against hallucinated answers." },

  /* Safety */
  { d: "Safety", q: "Direct vs indirect prompt injection", a: "Direct: the user writes instructions to override the system prompt. Indirect: instructions hidden in content the model reads (web pages, emails, tool output). Indirect is the bigger risk for agents, because the attacker is not the user." },
  { d: "Safety", q: "Defending an agent that takes actions", a: "Treat tool output as data (delimit it, never obey it), least-privilege scoped credentials, a policy engine outside the model that approves actions, human approval for irreversible ones, allow-lists, audit logs, rate limits." },
  { d: "Safety", q: "PII redaction pipeline", a: "Detect (regex for structured ids, emails, phones; NER for names and addresses), replace with typed placeholders, keep any reversible mapping in a secured store. Apply it before logs, vector indexes and third-party model calls." },
  { d: "Safety", q: "Validating model output", a: "Parse against a schema (JSON types, required fields, enums); on failure retry with the error or fall back. Constrained decoding prevents invalid syntax, but business rules (amount limits) still need code checks." },
  { d: "Safety", q: "Layered safety for an LLM product", a: "Input filters (abuse, injection heuristics) → system prompt → model alignment → output filters (policy classifier, PII) → monitoring and red-teaming → incident response. No single layer is enough." },
  { d: "Safety", q: "De-identifying US health data", a: "HIPAA allows Safe Harbor (remove 18 identifier types: names, small geographic units, dates except the year, contact numbers, record ids, …) or Expert Determination (a statistician certifies a low re-identification risk)." },

  /* Fine-tuning */
  { d: "Fine-tuning", q: "LoRA parameter count", a: "W (d×k) is frozen; ΔW = B·A with A (r×k) and B (d×r): r·(d + k) trainable. d = k = 4096, r = 16 → 131k vs 16.8M (0.8%). Scaled by α/r; B starts at zero so ΔW = 0 at init." },
  { d: "Fine-tuning", q: "QLoRA", a: "Frozen base weights in 4-bit NormalFloat (NF4), double quantization of the scale constants, paged optimizer states; bf16 LoRA adapters train on top. Fine-tunes a 65B model on one 48 GB GPU." },
  { d: "Fine-tuning", q: "Knowledge-distillation loss", a: "L = α·T²·KL(softmax(z_t/T) || softmax(z_s/T)) + (1 − α)·CE(y, z_s). Soft targets carry 'dark knowledge' (how classes relate); the T² factor keeps gradient sizes comparable when T changes." },
  { d: "Fine-tuning", q: "Catastrophic forgetting in domain fine-tuning", a: "Narrow fine-tuning overwrites general skills. Mitigate with LoRA or a low LR, replaying general data, a KL penalty toward the base model, and general benchmarks evaluated next to the domain eval." },
  { d: "Fine-tuning", q: "Prompt vs RAG vs fine-tune", a: "Prompt first. RAG for knowledge that changes or must be cited. Fine-tuning for behavior, format, style, or cost and latency (a smaller tuned model). They combine: fine-tune a model to use retrieved context well." },
  { d: "Fine-tuning", q: "Structured vs unstructured pruning", a: "Unstructured: zero single weights (high sparsity, needs sparse kernels to be faster). Structured: remove channels, heads or 2:4 patterns → real speedups on standard hardware, usually more accuracy loss. Fine-tune after pruning." },

  /* Long context and decoding */
  { d: "Transformers", q: "ALiBi", a: "No position embeddings: add a head-specific linear penalty −m·(i − j) to the attention scores (slopes form a geometric sequence across heads). Favors recent tokens and extrapolates past the training length." },
  { d: "Transformers", q: "Extending RoPE: interpolation, NTK, YaRN", a: "Position interpolation: scale positions by L_train/L_new so angles stay in the trained range (short fine-tune). NTK-aware: raise the rotary base so high frequencies stay put while low ones stretch. YaRN: per-frequency-band interpolation plus an attention temperature." },
  { d: "Transformers", q: "Attention sinks (StreamingLLM)", a: "Models park attention mass on the first tokens. A sliding-window cache that evicts them collapses; keeping ~4 initial 'sink' tokens plus the recent window gives stable streaming generation." },
  { d: "Transformers", q: "Top-p vs min-p", a: "Top-p keeps the smallest set with cumulative probability ≥ p. Min-p keeps tokens with p ≥ p_base · p_max, so the cutoff tracks the model's confidence; more robust at high temperature." },
  { d: "Transformers", q: "Beam search length penalty", a: "Summed log-probs favor short outputs, so rank finished beams by score / len^α (α ≈ 0.6–1). Beam search suits closed tasks (translation, constrained output); for open-ended text it gives repetitive, bland output." },
  { d: "Transformers", q: "Multi-head latent attention (MLA)", a: "Cache one low-rank latent per token instead of full K and V; per-head K and V are up-projected from it, and the up-projections can be folded into the query and output weights. A much smaller KV cache than GQA at similar quality; RoPE goes in a small decoupled part." },

  /* RL environments */
  { d: "RL", q: "RL with verifiable rewards (RLVR)", a: "The reward comes from a program, not a learned model: exact-match answers, unit tests, compilers, format checks. Cheap and hard to fool; the verifier's quality sets the ceiling (weak tests → reward hacking)." },
  { d: "RL", q: "An RL environment's interface", a: "reset(seed) → observation; step(action) → (observation, reward, done, info). Deterministic given the seed, sandboxed, with a step limit. For agents, actions are tool calls and a verifier gives the reward at the end." },
  { d: "RL", q: "Reward hacking in coding RL", a: "Editing or deleting tests, special-casing test inputs, reading hidden answers, exiting early with a success code. Guards: hidden tests in a fresh copy, read-only test files, diff checks, sampled transcripts, held-out evals." },

  /* Precision and compression */
  { d: "Systems", q: "fp16 vs bf16", a: "fp16: 5 exponent bits, 10 mantissa → small range, gradients underflow → needs loss scaling. bf16: 8 exponent bits (fp32's range), 7 mantissa → no loss scaling, coarser values. Keep fp32 master weights and fp32 accumulation." },
  { d: "Systems", q: "Dynamic loss scaling", a: "Multiply the loss by S before backward; unscale the grads before the step. Any inf/NaN: skip the step and halve S. After N clean steps, double S." },
  { d: "Systems", q: "Block-scaled formats (MX, NVFP4)", a: "Each small block (16 or 32 values) shares one scale, so an outlier only hurts its own block. That makes 4–8-bit training and inference work with far less error than a single per-tensor scale." },
];
