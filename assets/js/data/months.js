/* The 10 months, week by week: goals, tasks, DSA and the "done when" bar.
 * What to WATCH and READ each week lives in course.js (PLAN.watch / PLAN.readings).
 * Each core/stretch item becomes a checkbox; progress is saved in your browser.
 * Assignment ids point into assignments.js (track = the week's applied-track assignment); projects.js says which weeks each project spans.
 */
window.PLAN = window.PLAN || {};

const AX = (id) => "https://arxiv.org/abs/" + id;

PLAN.setup = {
  title: "Setup phase",
  dates: "Dec 14–31, 2026",
  start: "2026-12-14",
  end: "2027-01-03",
  tasks: [
    "Install Ubuntu/WSL2 dev environment, CUDA PyTorch (verify Blackwell support: CUDA 12.8+ build), uv or conda, Weights & Biases (free personal tier) or TensorBoard",
    "Install Anki: free on Windows/Linux/Mac, AnkiDroid on Android, AnkiWeb in the browser (only the iPhone app is paid; you don't need it). This site also has a built-in Flashcards page",
    "Create decks: Math, DL, Transformers, RL, Systems, DSA patterns",
    "Create GitHub repos: from-scratch-ml (monorepo) + a profile README",
    "Turn Copilot/Cursor autocomplete OFF in the from-scratch repo",
    "Clean up LinkedIn/X headline: \"AI Engineer @ Wells Fargo · building LLMs from scratch in public\"",
    "Post #0: \"For the next 10 months I'm rebuilding modern AI from scratch, in public. Here's the plan.\"",
    "Re-solve 10 easy array/hashmap/two-pointer problems to warm up (see DSA page, Month 0 warm-up)",
    "Make a YouTube playlist for January's non-AI theme (Money & behavior) so it's ready on your phone",
    "Finish Vizuara's Building Neural Networks from Scratch: lectures 21–31 (optimizers, regularization, dropout) and both projects. Your setup videos are in order on the left",
    "Rebuild your NNFS library from a blank file, without the videos: Dense layer, ReLU, softmax-CE, SGD/momentum/Adam, dropout (the setup assignment)",
    "Watch Karpathy, Intro to LLMs (1 h) and Deep Dive into LLMs like ChatGPT (~3.5 h, in chunks): the big-picture map of the year",
    "Pick one fixed daily study slot (e.g. 6:30–8:00 AM or 9:00–10:30 PM) and write it down",
  ],
  assignment: "m0setup",
};

PLAN.months = [
  /* ================================================================ M1 */
  {
    n: 1, name: "January 2027", dates: "Jan 4–31", start: "2027-01-04", end: "2027-01-31",
    theme: "Math through code + autograd",
    goal: "Fix \"I can't do matrix manipulation.\" By the end you can derive and code gradients for any small model, and you think in shapes.",
    deliverable: "from-scratch-ml: linear/logistic regression, micrograd, NumPy tensor autograd",
    code: [{ t: "karpathy/micrograd", u: "https://github.com/karpathy/micrograd" }],
    papers: { deep: [], skim: [] },
    weeks: [
      {
        n: 1, dates: "Jan 4–10", start: "2027-01-04", end: "2027-01-10",
        title: "Shapes, matmul, broadcasting, einsum",
        core: [
          "Vectors, dot product as similarity/projection, a matrix as a linear transformation, matmul shape rules, broadcasting rules, einsum",
          "Shape drills: 30 small NumPy exercises (batch matmul, outer products, (B,T,C)@(C,H), reshape vs view vs transpose, keepdim). Write them yourself and put them in Anki",
          "Linear regression components 1–2 (model + MSE) from the worked example (Method page)",
        ],
        stretch: [],
        dsa: "Arrays & hashing (5 problems)",
        done: "You can predict the output shape of any einsum/broadcast expression without running it",
        assignment: "m1w1",
      },
      {
        n: 2, dates: "Jan 11–17", start: "2027-01-11", end: "2027-01-17",
        title: "Derivatives, chain rule, gradient descent",
        core: [
          "Derivative, partial derivative, gradient, Jacobian; the chain rule as \"multiply local gradients\"; finite-difference gradient checking",
          "Linear regression complete (all components incl. closed form vs GD/SGD/mini-batch, scaling, R²) → project on a dataset from your Datasets/ folder; match sklearn",
        ],
        stretch: ["Plot the loss surface and the GD path (contour plot)"],
        dsa: "Two pointers + sliding window (5)",
        done: "You derive ∂MSE/∂w with shapes on paper in under 5 min",
        assignment: "m1w2",
      },
      {
        n: 3, dates: "Jan 18–24", start: "2027-01-18", end: "2027-01-24",
        title: "Probability → losses",
        core: [
          "Random variables, expectation/variance, Bernoulli/categorical/Gaussian, maximum likelihood. Derive: Gaussian MLE → MSE; Bernoulli MLE → binary cross-entropy; categorical MLE → softmax cross-entropy. KL divergence and entropy",
          "Logistic regression + softmax regression from scratch; log-sum-exp trick (break it: naive softmax with large logits → NaN)",
          "Derive ∂CE/∂logits = softmax − onehot (the most important derivation in deep learning. Anki it.)",
        ],
        stretch: [],
        dsa: "Sliding window + stack (5)",
        done: "You derive ∂CE/∂logits closed-book and your softmax never NaNs",
        assignment: "m1w3", track: "m1w3-prob",
      },
      {
        n: 4, dates: "Jan 25–31", start: "2027-01-25", end: "2027-01-31",
        title: "Autograd",
        core: [
          "Build micrograd from a blank file (watch Karpathy once, then close the video and rebuild). Train an MLP on two-moons",
          "Upgrade to a vectorized tensor autograd in NumPy with matmul, add, ReLU, sum, softmax-CE ops. Derive the matmul backward: Y = XW ⇒ dX = dY·Wᵀ, dW = Xᵀ·dY (check with shapes)",
          "Monthly exam + Post #1: \"I derived backprop for matmul using only shapes\"",
        ],
        stretch: [],
        dsa: "Stack (3) + review (2)",
        done: "Your tensor autograd passes the finite-difference gradient check",
        assignment: "m1w4",
      },
    ],
    exit: "From a blank file in 60 min, write a 2-layer MLP with manual backprop in NumPy, gradient-check it, and train it.",
    exitAssignment: "m1exit",
  },

  /* ================================================================ M2 */
  {
    n: 2, name: "February 2027", dates: "Feb 1–28", start: "2027-02-01", end: "2027-02-28",
    theme: "Neural nets, optimizers, training dynamics, PyTorch internals",
    goal: "Understand why training works or fails. This is most of what \"ML debugging\" interview rounds ask about.",
    deliverable: "Optimizer library matched to torch.optim + CIFAR \"training dynamics lab\"",
    code: [
      { t: "PyTorch: autograd mechanics", u: "https://pytorch.org/docs/stable/notes/autograd.html" },
      { t: "PyTorch: extending torch.autograd.Function", u: "https://pytorch.org/docs/stable/notes/extending.html" },
      { t: "PyTorch: AMP", u: "https://pytorch.org/docs/stable/amp.html" },
    ],
    papers: { deep: [], skim: [{ t: "Muon optimizer (Keller Jordan's modded-nanogpt)", u: "https://github.com/KellerJordan/modded-nanogpt" }] },
    weeks: [
      {
        n: 1, dates: "Feb 1–7", start: "2027-02-01", end: "2027-02-07",
        title: "MLP internals + initialization",
        core: [
          "makemore bigram (counting, then a one-layer net) and the makemore MLP, each from a blank file",
          "Initialization: why variance explodes or vanishes; derive Xavier/Kaiming; plot activation/gradient histograms per layer (forward hooks)",
        ],
        stretch: [],
        dsa: "Binary search (5)",
        done: "Your MLP reaches dev loss below 2.2, and you can explain every activation histogram",
        assignment: "m2w1",
      },
      {
        n: 2, dates: "Feb 8–14", start: "2027-02-08", end: "2027-02-14",
        title: "Backprop ninja + normalization + residuals",
        core: [
          "Backprop ninja: manual backward through the whole makemore MLP (embedding, linear, BatchNorm, tanh, cross-entropy), checked against autograd",
          "BatchNorm (train vs eval mode, running stats; implement forward and backward), LayerNorm, RMSNorm; why transformers use LayerNorm/RMSNorm instead of BatchNorm",
          "Residual connections as gradient highways (train a 30-layer MLP with and without them); weight decay vs L2 (they differ under Adam)",
          "Math: eigenvalues/eigenvectors, SVD, PCA from scratch via SVD",
        ],
        stretch: [],
        dsa: "Binary search + linked list (5)",
        done: "Every manual gradient matches autograd (max abs diff < 1e-6); PCA via SVD matches sklearn up to sign",
        assignment: "m2w2",
      },
      {
        n: 3, dates: "Feb 15–21", start: "2027-02-15", end: "2027-02-21",
        title: "Optimizers from scratch",
        core: [
          "Implement SGD, momentum, Nesterov, RMSProp, Adam, AdamW as torch.optim.Optimizer subclasses; match torch.optim to 1e-6 on the same seed",
          "LR schedules: linear warmup + cosine decay; why warmup matters for Adam (bias correction, early variance)",
          "Memory accounting: Adam keeps 2 extra states → params + grads + 2 states in fp32 = 16 bytes/param. Anki it.",
        ],
        stretch: ["Read about Muon (Keller Jordan's modded-nanogpt speedrun) and implement it"],
        dsa: "Linked list (5)",
        done: "All six optimizers match torch.optim to 1e-6 over 100 steps",
        assignment: "m2w3",
        track: "m2w3-ml",
      },
      {
        n: 4, dates: "Feb 22–28", start: "2027-02-22", end: "2027-02-28",
        title: "PyTorch internals + training-dynamics lab",
        core: [
          "Tensor storage and strides, view vs reshape vs contiguous, a custom autograd.Function, hooks, DataLoader workers/pinned memory, bf16 autocast, torch.compile, torch.profiler",
          "Project: CIFAR-10 training-dynamics lab. A small ResNet (conv as matmul: implement im2col once) trained with your optimizers. Ablations: no norm / no residual / bad init / lr ×10 / no warmup. One plot per failure mode, plus \"how I'd diagnose this in production\"",
          "Monthly exam + Post #2: \"5 ways to break a neural net and how to spot each from the loss curve\"",
        ],
        stretch: [],
        dsa: "Review (5)",
        done: "Five failure-mode plots, each with a one-line diagnosis",
        assignment: "m2w4",
      },
    ],
    exit: "Given a diverging training run's loss and grad-norm plot, name three likely causes and the fix for each.",
    exitAssignment: "m2exit",
  },

  /* ================================================================ M3 */
  {
    n: 3, name: "March 2027", dates: "Mar 1–31", start: "2027-03-01", end: "2027-03-31",
    theme: "Transformers + pretraining from scratch",
    goal: "Write a modern decoder-only LLM (Llama-style) from a blank file and pretrain it. You've done self-attention before; this time it sticks.",
    deliverable: "GPT from a blank file + Replication #1: GPT-2 (124M) mini-reproduction",
    code: [
      { t: "karpathy/build-nanogpt", u: "https://github.com/karpathy/build-nanogpt" },
      { t: "CS336 Assignment 1 (stanford-cs336)", u: "https://github.com/stanford-cs336" },
      { t: "rasbt/LLMs-from-scratch (code + notebooks)", u: "https://github.com/rasbt/LLMs-from-scratch" },
    ],
    papers: {
      deep: [
        { t: "Attention Is All You Need", u: AX("1706.03762") },
        { t: "GPT-2: Language Models are Unsupervised Multitask Learners", u: "https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf" },
        { t: "RoFormer / RoPE", u: AX("2104.09864") },
        { t: "LLaMA", u: AX("2302.13971") },
      ],
      skim: [
        { t: "GLU Variants Improve Transformer (SwiGLU)", u: AX("2002.05202") },
        { t: "GQA", u: AX("2305.13245") },
      ],
    },
    weeks: [
      {
        n: 1, dates: "Mar 1–7", start: "2027-03-01", end: "2027-03-07",
        title: "Tokenizer + embeddings + attention",
        core: [
          "Component tree: tokenizer → embedding → [N × (RMSNorm → attention → residual → RMSNorm → MLP → residual)] → final norm → LM head → CE loss → sampling",
          "BPE tokenizer from scratch (train on TinyStories; encode/decode round-trip test; compare with tiktoken)",
          "Scaled dot-product attention: derive why divide by √d, causal mask, multi-head as reshape (B,T,C) → (B,H,T,C/H). Match F.scaled_dot_product_attention",
        ],
        stretch: [],
        dsa: "Trees (5)",
        done: "Your attention matches F.scaled_dot_product_attention (atol 1e-5); BPE round-trips any string",
        assignment: "m3w1",
      },
      {
        n: 2, dates: "Mar 8–14", start: "2027-03-08", end: "2027-03-14",
        title: "Modern components",
        core: [
          "Positional encodings: sinusoidal → learned → RoPE (implement, then verify the relative-position property numerically)",
          "SwiGLU MLP, RMSNorm, pre-norm vs post-norm (break it: post-norm without warmup), weight tying",
          "GQA/MQA (how much KV memory it saves); KV cache for generation; sampling with temperature / top-k / top-p",
        ],
        stretch: [],
        dsa: "Trees (5)",
        done: "RoPE: q·k depends only on (m−n); cached generation == uncached generation token-for-token",
        assignment: "m3w2",
      },
      {
        n: 3, dates: "Mar 15–21", start: "2027-03-15", end: "2027-03-21",
        title: "Pretrain your GPT",
        core: [
          "Assemble and overfit a single batch first. Then train a ~10–30M param model on TinyStories on your 5060 Ti; generate stories",
          "Training-loop hygiene: bf16, grad clipping, warmup+cosine, grad accumulation, checkpointing/resume, eval loss, W&B logging, tokens/sec and MFU. Learn the 6·N·D FLOP rule",
        ],
        stretch: ["Run CS336 Assignment 1's tests against your code"],
        dsa: "Heaps / priority queue (5)",
        done: "Coherent TinyStories samples + a W&B run with MFU logged",
        assignment: "m3w3", track: "m3w3-bughunt",
      },
      {
        n: 4, dates: "Mar 22–31", start: "2027-03-22", end: "2027-03-31",
        title: "Replication #1: GPT-2 small (124M) mini-reproduction",
        core: [
          "124M GPT-2 config on a FineWeb-Edu subset (~0.5–1B tokens, overnight runs); HellaSwag eval; compare your loss curve with Karpathy's reference and explain the gap (fewer tokens)",
          "Ablation (pick one): RoPE vs learned positions, or SwiGLU vs GELU, or tied vs untied embeddings",
          "Repo gpt2-from-scratch with a proper README + Post #3 (LinkedIn/X thread)",
        ],
        stretch: [],
        dsa: "Heaps (5)",
        done: "README with loss curve, HellaSwag number, one ablation plot",
        assignment: "m3w4",
      },
    ],
    exit: "In 45 min from a blank file, write causal multi-head attention + a transformer block + top-p sampling. (This is a real interview question.)",
    exitAssignment: "m3exit",
  },

  /* ================================================================ M4 */
  {
    n: 4, name: "April 2027", dates: "Apr 1–30", start: "2027-04-01", end: "2027-04-30",
    theme: "Scaling laws, efficiency, distributed training, MoE, data",
    goal: "Reason about compute, memory, and scale the way frontier-lab engineers do.",
    deliverable: "Replication #2: mini Chinchilla scaling laws + DDP from scratch + MoE layer",
    code: [
      { t: "CS336 Assignments 2 (systems), 3 (scaling), 4 (data)", u: "https://github.com/stanford-cs336" },
      { t: "KellerJordan/modded-nanogpt (README speedrun history)", u: "https://github.com/KellerJordan/modded-nanogpt" },
      { t: "VizuaraAI/DeepSeek-From-Scratch", u: "https://github.com/VizuaraAI/DeepSeek-From-Scratch" },
    ],
    papers: {
      deep: [
        { t: "Kaplan et al., Scaling Laws for Neural Language Models", u: AX("2001.08361") },
        { t: "Chinchilla: Training Compute-Optimal LLMs", u: AX("2203.15556") },
        { t: "ZeRO", u: AX("1910.02054") },
        { t: "Switch Transformer", u: AX("2101.03961") },
      ],
      skim: [
        { t: "FlashAttention", u: AX("2205.14135") },
        { t: "FineWeb", u: AX("2406.17557") },
        { t: "DeepSeek-V3 (MoE + MLA)", u: AX("2412.19437") },
        { t: "muP", u: AX("2203.03466") },
      ],
    },
    weeks: [
      {
        n: 1, dates: "Apr 1–7", start: "2027-04-01", end: "2027-04-07",
        title: "Compute and memory math",
        core: [
          "FLOPs per token (forward ≈ 2N, training ≈ 6N), activation memory, the KV cache size formula, arithmetic intensity and the roofline model",
          "Mixed precision (fp32/bf16/fp16/fp8 tradeoffs, loss scaling), gradient checkpointing (measure memory/time tradeoff on your GPT), gradient accumulation",
          "Online softmax in NumPy (the core trick behind FlashAttention; you'll build the kernel in Month 7)",
        ],
        stretch: [],
        dsa: "Graphs BFS/DFS (5)",
        done: "Your FLOP/memory calculator predicts your GPT's measured peak memory within 15%",
        assignment: "m4w1",
      },
      {
        n: 2, dates: "Apr 8–14", start: "2027-04-08", end: "2027-04-14",
        title: "Replication #2: mini Chinchilla scaling laws",
        core: [
          "Train 5–6 model sizes (~1M → 50M) at several token budgets on TinyStories/FineWeb-Edu; fit power laws; plot an IsoFLOP curve; estimate your compute-optimal tokens/param ratio and compare with Chinchilla's ~20",
          "Repo scaling-laws-mini + Post #4",
        ],
        stretch: [],
        dsa: "Graphs (5)",
        done: "IsoFLOP plot + fitted exponents in the README",
        assignment: "m4w2",
      },
      {
        n: 3, dates: "Apr 15–21", start: "2027-04-15", end: "2027-04-21",
        title: "Distributed training",
        core: [
          "Concepts: data parallel, all-reduce (ring all-reduce by hand on paper), ZeRO stages 1/2/3 = FSDP, tensor parallel (column/row split of an MLP, derived), pipeline parallel (bubbles), sequence/context parallel",
          "DDP from scratch with torch.distributed (all_reduce on gradients) on Kaggle 2×T4 (free); then built-in DDP; then FSDP. Measure scaling efficiency",
        ],
        stretch: ["Run FSDP on a small version of your GPT on Kaggle's 2×T4 and compare memory per GPU with DDP"],
        dsa: "Backtracking (refresh Striver recursion) (5)",
        done: "Your DDP gives identical weights to single-GPU training with the same global batch",
        assignment: "m4w3", track: "m4w3-jax",
      },
      {
        n: 4, dates: "Apr 22–30", start: "2027-04-22", end: "2027-04-30",
        title: "MoE + data",
        core: [
          "Mixture-of-experts layer from scratch: top-k router, load-balancing auxiliary loss, capacity factor; swap it into your GPT and compare at equal active params",
          "Data pipeline basics: deduplication (MinHash idea), quality filtering (FineWeb-Edu classifier idea), tokenization throughput, data mixing",
          "Monthly exam + Post #5: \"How many GPUs to train a 7B model? Do the math with me\"",
        ],
        stretch: [],
        dsa: "Backtracking (5)",
        done: "MoE vs dense loss curves at equal active params; expert-load histogram",
        assignment: "m4w4",
        track: "m4w4-longctx",
      },
    ],
    exit: "On a whiteboard, estimate memory and training time for a 7B model on 1T tokens on H100s, and choose a parallelism strategy.",
    exitAssignment: "m4exit",
  },

  /* ================================================================ M5 */
  {
    n: 5, name: "May 2027", dates: "May 1–31", start: "2027-05-01", end: "2027-05-31",
    theme: "RL fundamentals + post-training I (SFT, LoRA, reward models, DPO)",
    goal: "RL from first principles, then SFT → reward models → DPO on real small LLMs.",
    deliverable: "PPO from scratch + Replication #3: DPO",
    code: [
      { t: "CleanRL (open only after writing your own)", u: "https://github.com/vwxyzjn/cleanrl" },
      { t: "Hugging Face TRL docs", u: "https://huggingface.co/docs/trl" },
      { t: "CS336 Assignment 5 (alignment)", u: "https://github.com/stanford-cs336" },
      { t: "Gymnasium", u: "https://gymnasium.farama.org" },
    ],
    papers: {
      deep: [
        { t: "PPO", u: AX("1707.06347") },
        { t: "GAE", u: AX("1506.02438") },
        { t: "InstructGPT", u: AX("2203.02155") },
        { t: "DPO", u: AX("2305.18290") },
        { t: "LoRA", u: AX("2106.09685") },
      ],
      skim: [
        { t: "QLoRA", u: AX("2305.14314") },
        { t: "Constitutional AI", u: AX("2212.08073") },
      ],
    },
    weeks: [
      {
        n: 1, dates: "May 1–7", start: "2027-05-01", end: "2027-05-07",
        title: "RL foundations",
        core: [
          "MDPs, returns, discount factor, value and Q functions, Bellman equations; value iteration + tabular Q-learning on FrozenLake (Gymnasium)",
          "Derive the policy gradient (REINFORCE) by hand (log-derivative trick); implement it on CartPole; add a baseline and measure the variance reduction",
        ],
        stretch: [],
        dsa: "DP 1D (5)",
        done: "REINFORCE solves CartPole (avg return ≥ 475); baseline variance plot",
        assignment: "m5w1",
      },
      {
        n: 2, dates: "May 8–14", start: "2027-05-08", end: "2027-05-14",
        title: "Actor-critic + PPO from scratch",
        core: [
          "Advantage, actor-critic, GAE (derive it as an exponentially weighted TD sum), PPO clipped objective (why clip?), entropy bonus, value loss",
          "PPO from a blank file on CartPole → LunarLander; compare with CleanRL. Break it: remove clipping, remove advantage normalization",
        ],
        stretch: [],
        dsa: "DP 1D (5)",
        done: "PPO solves LunarLander (≥ 200) and your GAE passes the unit tests",
        assignment: "m5w2",
      },
      {
        n: 3, dates: "May 15–21", start: "2027-05-15", end: "2027-05-21",
        title: "SFT + LoRA",
        core: [
          "SFT on Qwen 0.5B (or a similar small open model): chat templates, loss masking on prompt tokens, packing; evaluate before and after",
          "LoRA layer from scratch (A·B low-rank update, scaling α/r, merge for inference); verify against PEFT; QLoRA concept (4-bit NF4 base)",
        ],
        stretch: [],
        dsa: "DP 2D (5)",
        done: "Merged LoRA output == unmerged output (atol 1e-5); SFT before/after table",
        assignment: "m5w3",
        track: "m5w3-compress",
      },
      {
        n: 4, dates: "May 22–31", start: "2027-05-22", end: "2027-05-31",
        title: "Reward models + Replication #3: DPO",
        core: [
          "Reward modeling: Bradley–Terry loss; train a small RM on a preference dataset",
          "Derive DPO from the RLHF objective (closed-form optimal policy → implicit reward). Implement the DPO loss from scratch; train SFT → DPO on Qwen 0.5B; measure DPO-vs-SFT win-rate with an LLM judge; plot reward margins and the implicit KL",
          "Repo dpo-from-scratch + Post #6",
          "🎯 Practice interviews: apply to 3–5 AI startups/labs you'd be okay joining (interview reps before the real loops)",
        ],
        stretch: [],
        dsa: "DP 2D (5)",
        done: "Win-rate with a confidence interval + reward-margin plot in README",
        assignment: "m5w4",
      },
    ],
    exit: "Derive the policy gradient and the DPO loss on paper, closed-book.",
    exitAssignment: "m5exit",
  },

  /* ================================================================ M6 */
  {
    n: 6, name: "June 2027", dates: "Jun 1–30", start: "2027-06-01", end: "2027-06-30",
    theme: "Post-training II: RL for reasoning (GRPO) + evals",
    goal: "The most in-demand skill of 2026–27: RL with verifiable rewards on LLMs. Plus rigorous evals.",
    deliverable: "Replication #4: R1-Zero-style GRPO on a small model + eval harness",
    code: [
      { t: "TRL GRPOTrainer", u: "https://huggingface.co/docs/trl/main/en/grpo_trainer" },
      { t: "verl (read the code)", u: "https://github.com/volcengine/verl" },
      { t: "TinyZero (R1-Zero recipe on small models)", u: "https://github.com/Jiayi-Pan/TinyZero" },
      { t: "UK AISI Inspect", u: "https://inspect.aisi.org.uk" },
      { t: "EleutherAI lm-evaluation-harness", u: "https://github.com/EleutherAI/lm-evaluation-harness" },
    ],
    papers: {
      deep: [
        { t: "DeepSeekMath (GRPO)", u: AX("2402.03300") },
        { t: "DeepSeek-R1", u: AX("2501.12948") },
        { t: "Understanding R1-Zero-Like Training (Dr. GRPO)", u: AX("2503.20783") },
        { t: "Adding Error Bars to Evals (Evan Miller)", u: AX("2411.00640") },
      ],
      skim: [
        { t: "DAPO", u: AX("2503.14476") },
        { t: "Specification gaming / reward hacking (DeepMind blog)", u: "https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/" },
      ],
    },
    weeks: [
      {
        n: 1, dates: "Jun 1–7", start: "2027-06-01", end: "2027-06-07",
        title: "RLHF with PPO for LLMs (concepts) + GRPO math",
        core: [
          "The 4-model PPO-RLHF setup (policy, reference, reward, value), per-token KL penalty, why it's expensive",
          "GRPO: group-relative advantages, no value model. Derive the GRPO objective; know the Dr. GRPO critique (length/std normalization bias)",
        ],
        stretch: [],
        dsa: "DP 2D (5)",
        done: "One-page derivation of GRPO vs PPO-RLHF in your journal",
        assignment: "m6w1",
        track: "m6w1-decoding",
      },
      {
        n: 2, dates: "Jun 8–14", start: "2027-06-08", end: "2027-06-14",
        title: "GRPO from scratch",
        core: [
          "Write the GRPO loop yourself: sample G completions per prompt → verifiable reward (exact-match answer + format) → group-normalized advantages → clipped policy loss + KL. Qwen 0.5B + LoRA on GSM8K-style or Countdown problems, within 12 GB",
          "Compare your numbers with TRL GRPOTrainer on the same setup",
        ],
        stretch: [],
        dsa: "Graphs: topological sort, Dijkstra (5)",
        done: "Reward goes up and your loss matches TRL's on a fixed batch",
        assignment: "m6w2", track: "m6w2-practical",
      },
      {
        n: 3, dates: "Jun 15–21", start: "2027-06-15", end: "2027-06-21",
        title: "Replication #4: R1-Zero-style \"aha\" on a small model",
        core: [
          "Reproduce TinyZero-style results on Countdown (or a multiplication task): track reward, response length, and emergent self-verification. Find reward hacking and fix it (e.g., format exploits)",
          "Ablations: group size, KL coefficient, with/without std normalization",
          "Repo grpo-reasoning-small + Post #7 (likely your highest-engagement post; spend time on the plots)",
        ],
        stretch: [],
        dsa: "Graphs (5)",
        done: "Reward + length curves, one reward-hack found and fixed, 3 ablations",
        assignment: "m6w3",
        track: "m6w3-agents",
      },
      {
        n: 4, dates: "Jun 22–30", start: "2027-06-22", end: "2027-06-30",
        title: "Evals + portfolio checkpoint",
        core: [
          "Build an eval harness (Inspect or your own): multiple-choice + generative tasks, confidence intervals, paired comparisons, contamination checks, LLM-as-judge with a judge-agreement study",
          "🧭 Month-6 checkpoint: resume rewrite (lead with replications + Wells Fargo GenAI impact with numbers)",
          "Portfolio page: link each repo with a one-line result",
          "1-page \"spike notes\": most fun domain, best results, most post response (input for the Aug 31 spike decision)",
          "Start 8 STAR stories: conflict, failure, ambiguity, impact, leadership, disagreement with a senior, fast learning, an ethics/safety call",
          "Spend 1 hour checking what's new in post-training/RL (new GRPO variants etc.) and update Months 7–10 if needed",
        ],
        stretch: [],
        dsa: "Mixed review (5)",
        done: "Eval harness reports mean ± 95% CI and paired differences",
        assignment: "m6w4",
        track: "m6w4-rag",
      },
    ],
    exit: "In a mock \"research discussion,\" explain your GRPO project for 15 min and handle \"why did that happen?\" follow-ups.",
    exitAssignment: "m6exit",
  },

  /* ================================================================ M7 */
  {
    n: 7, name: "July 2027", dates: "Jul 1–31", start: "2027-07-01", end: "2027-07-31",
    theme: "Inference + GPU performance (Triton) · applications open",
    goal: "Understand what makes models fast. Write real GPU kernels in Triton.",
    deliverable: "Replication #5: FlashAttention forward in Triton + speculative decoding",
    code: [
      { t: "Triton tutorials (vector add → fused softmax → matmul → fused attention)", u: "https://triton-lang.org/main/getting-started/tutorials/index.html" },
      { t: "vLLM docs (PagedAttention)", u: "https://docs.vllm.ai" },
      { t: "GPU MODE lectures (code)", u: "https://github.com/gpu-mode/lectures" },
    ],
    papers: {
      deep: [
        { t: "FlashAttention", u: AX("2205.14135") },
        { t: "FlashAttention-2", u: AX("2307.08691") },
        { t: "Speculative decoding (Leviathan et al.)", u: AX("2211.17192") },
        { t: "PagedAttention / vLLM", u: AX("2309.06180") },
      ],
      skim: [
        { t: "LLM.int8()", u: AX("2208.07339") },
        { t: "GPTQ", u: AX("2210.17323") },
      ],
    },
    weeks: [
      {
        n: 1, dates: "Jul 1–7", start: "2027-07-01", end: "2027-07-07",
        title: "GPU model + first kernels",
        core: [
          "GPU architecture (SMs, warps, threads/blocks, HBM vs SRAM/shared memory), memory-bound vs compute-bound, roofline for your 5060 Ti",
          "Triton: vector add → fused softmax → benchmark against PyTorch",
          "🎯 Applications: final target list (Applications page), ask for referrals, apply to the first batch (Jul 15 onward)",
        ],
        stretch: [],
        dsa: "Intervals + greedy (3) + 1 practical-coding drill",
        done: "Fused softmax beats the eager PyTorch version at long rows",
        assignment: "m7w1",
        track: "m7w1-vector",
      },
      {
        n: 2, dates: "Jul 8–14", start: "2027-07-08", end: "2027-07-14",
        title: "Matmul + FlashAttention in Triton",
        core: [
          "Tiled matmul in Triton (block sizes, autotuning)",
          "Replication #5: FlashAttention forward in Triton: tiling + online softmax (from Month 4) + causal masking; check against SDPA with allclose; benchmark speed and memory across sequence lengths",
        ],
        stretch: [],
        dsa: "Tries + union-find (3) + 1 practical drill",
        done: "allclose vs SDPA + a speed/memory vs sequence-length plot",
        assignment: "m7w2", track: "m7w2-concurrency",
      },
      {
        n: 3, dates: "Jul 15–21", start: "2027-07-15", end: "2027-07-21",
        title: "Inference tricks",
        core: [
          "KV cache memory math; continuous batching and PagedAttention concepts; serve a model with vLLM and measure latency/throughput",
          "Quantization from scratch: absmax and zero-point int8, per-channel vs per-tensor, int4 group quantization; measure perplexity vs bits on your GPT-2",
          "Speculative decoding from scratch (small draft model + target model, rejection sampling); measure speedup and acceptance rate",
        ],
        stretch: [],
        dsa: "Greedy (3) + math & geometry (5) + 1 practical drill",
        done: "Perplexity-vs-bits plot; speculative decoding output distribution == target model's",
        assignment: "m7w3",
      },
      {
        n: 4, dates: "Jul 22–31", start: "2027-07-22", end: "2027-07-31",
        title: "Wrap-up + interview systems prep",
        core: [
          "Repos triton-flashattention + inference-from-scratch + Post #8",
          "ML system design practice: \"Design an LLM inference service at 10k QPS\", \"Design an eval platform\", \"Design an RLHF training pipeline\"",
        ],
        stretch: [],
        dsa: "Greedy + bit manipulation (8) + 1 practical drill",
        done: "Three system designs written up with the 8-step framework",
        assignment: "m7w4",
        track: "m7w4-serving",
      },
    ],
    exit: "Explain FlashAttention on a whiteboard (why it's faster although it does more FLOPs).",
    exitAssignment: "m7exit",
  },

  /* ================================================================ M8 */
  {
    n: 8, name: "August 2027", dates: "Aug 1–31", start: "2027-08-01", end: "2027-08-31",
    theme: "Interpretability + multimodal/diffusion breadth · applications",
    goal: "Cover the last domains (interpretability matters at Anthropic and is important at GDM/OpenAI) and pick your spike.",
    deliverable: "Replication #6: SAE on GPT-2 + CLIP/DDPM mini builds",
    code: [
      { t: "ARENA interpretability exercises", u: "https://arena.education" },
      { t: "TransformerLens", u: "https://github.com/TransformerLensOrg/TransformerLens" },
      { t: "SAELens", u: "https://github.com/jbloomAus/SAELens" },
      { t: "Transformer Circuits thread", u: "https://transformer-circuits.pub" },
    ],
    papers: {
      deep: [
        { t: "A Mathematical Framework for Transformer Circuits (2021)", u: "https://transformer-circuits.pub/2021/framework/index.html" },
        { t: "In-context Learning and Induction Heads (2022)", u: "https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html" },
        { t: "Towards Monosemanticity (2023)", u: "https://transformer-circuits.pub/2023/monosemantic-features/index.html" },
      ],
      skim: [
        { t: "CLIP", u: AX("2103.00020") },
        { t: "DDPM", u: AX("2006.11239") },
        { t: "ViT", u: AX("2010.11929") },
      ],
    },
    weeks: [
      {
        n: 1, dates: "Aug 1–7", start: "2027-08-01", end: "2027-08-07",
        title: "Mech interp foundations",
        core: [
          "Residual stream view, attention heads as reading/writing; with TransformerLens on GPT-2 small: logit lens, activation patching, find induction heads; linear probes",
        ],
        stretch: [],
        dsa: "Mock interview #1 (timed, 2 problems, someone watching or self-recorded)",
        done: "Induction-head score map for GPT-2 small + one patching plot",
        assignment: "m8w1", track: "m8w1-recsys",
      },
      {
        n: 2, dates: "Aug 8–14", start: "2027-08-08", end: "2027-08-14",
        title: "Replication #6: sparse autoencoder on GPT-2",
        core: [
          "Train an SAE (L1 or TopK) on GPT-2-small residual-stream activations; dead-latent handling; reconstruction vs sparsity tradeoff; inspect and label 20 features; one feature-steering experiment",
          "Repo sae-gpt2 + Post #9",
        ],
        stretch: [],
        dsa: "2 problems + 1 practical drill",
        done: "L0 vs reconstruction-loss frontier plot + 20 labelled features",
        assignment: "m8w2",
      },
      {
        n: 3, dates: "Aug 15–21", start: "2027-08-15", end: "2027-08-21",
        title: "Breadth sprint: multimodal + diffusion",
        core: [
          "CLIP contrastive loss from scratch (InfoNCE; temperature), a tiny CLIP on a small image-caption set; a ViT refresh (your old repo: rebuild from blank)",
          "DDPM from scratch on MNIST: derive the forward noising closed form, the noise-prediction loss, sampling (your VAE background helps)",
        ],
        stretch: [],
        dsa: "2 problems + 1 practical drill",
        done: "MNIST samples from your DDPM + CLIP retrieval accuracy",
        assignment: "m8w3",
      },
      {
        n: 4, dates: "Aug 22–31", start: "2027-08-22", end: "2027-08-31",
        title: "Choose your spike + flagship design",
        core: [
          "🧭 Spike decision (deadline Aug 31). Score each domain 1–5 on: enjoyment · result quality · hiring demand · fit with target teams · fit on 12 GB. Pick the top one (use the Spike Scorer on the Flagship page)",
          "Write a 1-page flagship proposal: question, hypothesis, experiments, compute budget, what success looks like",
          "Interview: respond to recruiters, schedule loops, practice \"why this company\" answers",
        ],
        stretch: [],
        dsa: "Mock interview #2 + mixed (3) + math & bit tricks (5)",
        done: "Flagship proposal written; spike chosen",
        assignment: "m8w4",
        track: "m8w4-vlm",
      },
    ],
    exit: "Two full mocks (coding + ML) passed with notes.",
    exitAssignment: "m8exit",
  },

  /* ================================================================ M9 */
  {
    n: 9, name: "September 2027", dates: "Sep 1–30", start: "2027-09-01", end: "2027-09-30",
    theme: "Flagship project (your spike) + interview loops",
    goal: "One deep, original-ish project in your spike, while running interview loops. Weekly time shift: Mon/Tue/Thu/Sat = flagship · Wed/Fri = interview prep · Sun = mock + writing.",
    deliverable: "Flagship v1 + mini original research write-up",
    code: [
      { t: "TRL", u: "https://github.com/huggingface/trl" },
      { t: "TransformerLens", u: "https://github.com/TransformerLensOrg/TransformerLens" },
      { t: "SAELens", u: "https://github.com/jbloomAus/SAELens" },
      { t: "karpathy/nanochat", u: "https://github.com/karpathy/nanochat" },
      { t: "vLLM", u: "https://github.com/vllm-project/vllm" },
    ],
    papers: { deep: [], skim: [] },
    weeks: [
      { n: 1, dates: "Sep 1–7", start: "2027-09-01", end: "2027-09-07", title: "Flagship baseline",
        core: ["Flagship baseline reproduced", "Experiment tracking set up", "Predictions written down before every run"], stretch: [], dsa: "2 mocks this week (trade with peers or self-record)", done: "Baseline number matches the paper/your earlier run", assignment: "m9w1", track: "m9w1-rlenv" },
      { n: 2, dates: "Sep 8–14", start: "2027-09-08", end: "2027-09-14", title: "Main experiments",
        core: ["Main experiments", "Daily research log", "Open-source: open a docs-fix or test PR on a repo you used (TRL, TransformerLens, nanochat/nanoGPT forks, vLLM docs/tests, SAELens)"], stretch: [], dsa: "2 mocks", done: "Main result plot exists", assignment: "m9w2", track: "m9w2-guardrails" },
      { n: 3, dates: "Sep 15–21", start: "2027-09-15", end: "2027-09-21", title: "Ablations + analysis",
        core: ["Ablations + analysis", "Contact one or two researchers whose work you build on (short, specific message with your result)"], stretch: [], dsa: "2 mocks", done: "3 ablations with error bars", assignment: "m9w3", track: "m9w3-mlops" },
      { n: 4, dates: "Sep 22–30", start: "2027-09-22", end: "2027-09-30", title: "Flagship v1 write-up",
        core: ["Flagship v1 write-up (blog-quality, arXiv-style if strong enough)", "Post #10 (big thread)", "Review every rejection for lessons"], stretch: [], dsa: "2 mocks", done: "Write-up published", assignment: "m9w4", track: "m9w4-detect" },
    ],
    exit: "Flagship v1 published; at least one OSS PR opened.",
    exitAssignment: "m9exit",
  },

  /* ================================================================ M10 */
  {
    n: 10, name: "October 2027", dates: "Oct 1–31", start: "2027-10-01", end: "2027-10-31",
    theme: "Interview loops, offers, and what comes next",
    goal: "Land the offer, negotiate well, and set up the next six months whatever happens.",
    deliverable: "Offers 🎯 + flagship v2 + plan for next year",
    code: [],
    papers: { deep: [], skim: [] },
    weeks: [
      { n: 1, dates: "Oct 1–7", start: "2027-10-01", end: "2027-10-07", title: "Final loops (1/2)",
        core: ["Before each onsite: re-read your repos", "Redo the ML coding drill list (Drills page)", "Re-read the company's recent papers and blog posts; watch a Dwarkesh episode with researchers from that lab"], stretch: [], dsa: "Company-tagged problems + mocks", done: "", assignment: "m10w1", track: "m10w1-sysdesign" },
      { n: 2, dates: "Oct 8–14", start: "2027-10-08", end: "2027-10-14", title: "Final loops (2/2)",
        core: ["Same prep routine before every onsite", "Before any Anthropic loop: Lex Fridman with Dario Amodei, Amanda Askell & Chris Olah"], stretch: [], dsa: "Company-tagged problems + mocks", done: "", assignment: "m10w1" },
      { n: 3, dates: "Oct 15–21", start: "2027-10-15", end: "2027-10-21", title: "Negotiation",
        core: ["Use your August negotiation script", "Re-watch Chris Voss (Talks at Google) the night before each offer call", "Get competing offers in writing; negotiate level, not just salary"], stretch: [], dsa: "—", done: "", assignment: "m10w3" },
      { n: 4, dates: "Oct 22–31", start: "2027-10-22", end: "2027-10-31", title: "Flagship v2 + next plan",
        core: ["Flagship v2", "Next 6-month plan: (a) start at the lab, (b) second round with a stronger flagship + Anthropic Fellows/MATS, (c) decide on online MS / MBA timing", "Retrospective post: \"10 months, 6 paper replications, what I learned\""], stretch: [], dsa: "—", done: "", assignment: "m10w4" },
    ],
    exit: "Offer ☐",
    exitAssignment: null,
  },
];
