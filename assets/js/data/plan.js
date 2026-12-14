/* Narrative sections of the plan, as Markdown.
 * [[v:key]] renders a video link: key is a YouTube ID from library.js, or a name from videos.js
 * (channels, playlists, talks).
 * Supported markdown: # headings, paragraphs, - lists, 1. lists, | tables |, **bold**, *italic*,
 * `code`, ```code blocks```, [links](url), > quotes, ---.
 */
window.PLAN = window.PLAN || {};

PLAN.meta = {
  title: "78-Week Plan: AI Research Engineer",
  subtitle: "Google DeepMind / Meta / OpenAI / Anthropic",
  start: "2027-01-04",
  end: "2028-07-02",
  setupStart: "2026-12-14",
  motto: "Derive it, build it from a blank file, break it, teach it, rebuild it in a week.",
};

PLAN.sections = [
  {
    id: "overview",
    title: "Overview",
    icon: "🧭",
    md: `
# 78-Week Plan: AI Research Engineer at Google DeepMind / Meta / OpenAI / Anthropic

| | |
|---|---|
| **Runs** | ⟦2027-01-04|wmdy⟧ → ⟦2028-07-02|wmdy⟧: 78 dated weeks in 12 units (plus an optional setup week, ⟦2026-12-14~2027-01-03|r⟧) |
| **Phase 1 · Interview-ready** | Weeks 1–46, ⟦2027-01-04~2027-11-21|ra⟧ (units 1–8): math from scratch, neural nets, transformers, pretraining, scaling, RL and post-training, GPU kernels, interpretability, the flagship |
| **Interview season** | Weeks 47–60, ⟦2027-11-22~2028-02-27|ra⟧ (unit 9): loops, DSA and design first; generative models and Bayesian ML at half pace |
| **Phase 2 · Mastery** | Weeks 61–78, ⟦2028-02-28~2028-07-02|ra⟧ (units 10–12): deep RL, learning theory, convex optimization, information theory, SSMs, self-supervised learning, graphs, classical ML |
| **Target role** | Research Engineer (RE). No PhD or Masters needed |
| **Budget** | 20 h/week next to a full-time job: 2 h each weekday, 5 h on Saturday and on Sunday. Plus 30 min/day of a non-AI video or podcast (not counted) |
| **Math** | From scratch, inside the weeks: each week opens with its math (linear algebra, calculus, probability, statistics, optimization, information theory), with problems by hand and a tested math kit, then the course part uses it the same week |
| **Hardware** | RTX 5060 Ti 12 GB, plus free Kaggle GPUs (2×T4) for multi-GPU practice |
| **Applying** | Applications open in unit 7 (⟦2027-09-13~2027-10-31|mr⟧) and go out with the flagship in ⟦2027-11-21|M⟧; loops run ⟦2027-11-22~2028-02-27|mr⟧ |
| **Building in public** | GitHub repo for every project, plus one small post every Sunday (the site drafts it for you) |
| **Cost** | ₹0. Every video, course, paper, tool and GPU in this plan is free |

**Every week has a date.** Week N is due on its Sunday. The home page shows "Week X of 78 · due · days left", a pace bar against the calendar, and any past week you haven't finished. Each unit ends with a review week: your catch-up buffer and the unit's exit test.

**Resource rule: videos only, no books.** Every topic is learned from a video, and every week lists its videos in order: the math videos first, then Vizuara (slow, whiteboard, from scratch: the style you loved in the NNFS series), then Karpathy and the build-along lectures, then university depth. The only text you'll read is (1) the papers you replicate, because reading the paper is the replication skill labs test, plus a few short classic posts (Karpathy, colah) listed on the week's page, (2) library docs while you code against an API (PyTorch, Triton, TRL), and (3) assignment handouts (CS336 + the assignments on this site). No textbooks.

**The Karpathy path.** Karpathy got where he is by building every idea from a blank file, training it, breaking it and explaining it in public. The **Projects** page turns that into 21 projects: micrograd, makemore, a tokenizer, GPT, GPT-2, then six paper replications and a flagship. Each has a build list, a measurable target and a starter kit with tests.

> **One sentence to remember:** Derive it, build it from a blank file, break it, teach it, rebuild it in a week.
`,
  },
  {
    id: "read-first",
    title: "0 · Read this first",
    icon: "⚠️",
    md: `
# 0. Why your past plans stalled, and what's different now

You have covered a lot: the iNeuron full-stack DS course, YOLO/DeepSort/segmentation, a ViT, a VAE, a self-attention Transformer, RAG, LangGraph agents, and Striver recursion/DP/trees. You also have at least six old plans (Planning.txt, till november.txt, PLAN FOR DEEP LEARNING.txt, MAIN TOPICS NEEDED TO BE COMPLETED.txt, …).

**The pattern:** a lot of breadth, followed by video → code-along → forget. That gives you *recognition* ("I've seen this"). It doesn't give you *recall* ("I can write it from a blank file"). RE interviews test recall.

This plan changes five things:

| Old way | New way |
|---|---|
| Watch video, code along | Derive on paper → write from a blank file → test against PyTorch → break it on purpose |
| Video was the whole process | Video is step 1 only: watch once without coding along, close it, rebuild from a blank file |
| Scattered notebooks in 20 folders | One monorepo (.py files + tests), one repo per flagship project |
| Learn once, move on | Spaced repetition (Anki / Flashcards page) + a weekly blank-file rebuild of something you built weeks ago |
| Many topics at once (CV + Kaggle + GMAT + …) | One theme per unit, always one hands-on build |
| Skipping the math, then getting lost in papers | Math first, every week, from scratch: problems by hand plus a tested math kit |
| No deadline, so plans drift | 78 dated weeks, each due on its Sunday, with a pace bar and a 5-question self-check |
| Learning in private | Teaching in public: a post every week. If you can't explain it, you don't know it yet |

## Rule for AI assistants (including the AI Tutor on this site)

Use them as a **tutor**: explain, quiz you, review your code *after* you've written it. **Never let them write your from-scratch implementations.** Stanford's CS336 handout warns about this directly: AI can solve the assignments for you, and then you learn nothing. Turn Copilot/Cursor autocomplete off in your from-scratch repo.

The AI Tutor on this site is configured with exactly this rule: it gives hints, asks questions, and reviews code you paste, but refuses to hand you full solutions to the assignments.
`,
  },
  {
    id: "labs",
    title: "1 · What labs test",
    icon: "🏢",
    md: `
# 1. What these labs test (late 2026)

These come from candidate reports and prep guides, not official documentation. Loops vary by team; check each posting.

| Company | What the RE loop usually looks like | What to prioritize |
|---|---|---|
| **Google DeepMind / Google** | Recruiter call → 2 coding interviews (LeetCode medium, sometimes framed around ML/probability) + 1 ML fundamentals interview → ML design + conversation with a lead researcher. Some teams use quizzes on CS/math/ML/stats | DSA (yes, still), ML fundamentals (optimization, regularization, losses, transformers), linear algebra and probability (quiz speed), ML design, JAX and TPUs |
| **Meta (MSL / FAIR / GenAI)** | Classic Meta coding rounds (2 problems in 45 min, speed matters) + ML design + behavioral; research roles add a project deep-dive | DSA speed, ML system design (mostly ranking and recommendations: feed, ads, friend suggestions), behavioral stories |
| **OpenAI** | Recruiter screen → front-loaded ML/stats depth → practical coding (reports mention pandas data cleaning, writing a data loader with tests) → hiring manager project deep-dive | Practical, production-quality Python; concurrency; ML debugging; project depth |
| **Anthropic** | Recruiter → async coding (CodeSignal, multi-part problems that build on each other) and/or a take-home → onsite (coding, deep technical dive, system design, research discussion) → values/mission ("Why Anthropic?", AI safety views). Some roles ask for a writing sample. Postings say credentials and publications are not required | Clean practical coding under time pressure, writing, safety literacy, RL/evals |

The **Company loops** page (Practice → Company loops) maps every round above to the kits, drills, designs, videos and flashcards on this site, with a readiness checklist for each lab.

**Demand right now:** analyses of 2026 job boards point to **post-training and RL** (SFT, RLHF, DPO, GRPO, reward models, RL for reasoning) as the largest area, followed by **evals** and **inference/GPU kernels** (Triton/CUDA). Anthropic's postings list Python, distributed systems, RL, evals, large-scale training, PyTorch and JAX. The plan covers every domain, and post-training/RL gets the most weeks because that's where most of the hiring is.

**Your edge:** you already ship GenAI systems in a regulated bank (RAG, agents, evals, latency/cost tradeoffs). Most "from-scratch" candidates can't claim that. The plan adds the depth you're missing: the from-scratch, research-replication side.

## Locations

- Google DeepMind and Google Research have teams in Bangalore. Meta's research teams are mostly in the US/UK.
- Anthropic opened a Bengaluru office in Feb 2026. India hiring so far leans toward applied AI roles. RE roles are mostly in SF/London.
- Visa sponsorship differs by company and role. Look at it for each posting.
- **Side doors worth watching:** the Anthropic Fellows Program (4 months, paid, explicitly no PhD/publications required; several cohorts a year; the ML Systems & RL track has been rolling; it does not sponsor visas) and MATS. Both are strong routes into labs for people without degrees.

## Honest calibration

Going from where you are now to a frontier-lab RE offer by ⟦2028-02-27|season⟧ at 20 h/week is ambitious but possible, *only* if you execute steadily and the portfolio is real. Phase 1 (46 weeks) is built to make you interview-ready by ⟦2027-11-21|My⟧. If the first round of loops doesn't land, the same portfolio gets you into strong AI-lab/startup RE roles, and Phase 2 (theory, deep RL, architectures) makes the second attempt about 6 months later much stronger. Nothing is wasted either way.
`,
  },
  {
    id: "learn-skip",
    title: "2 · Learn vs skip",
    icon: "🎯",
    md: `
# 2. What to learn and what to skip

## Learn (core)

- **Math from scratch, through code:** linear algebra (vectors to SVD and eigen-decomposition), calculus (derivatives to matrix calculus and the Jacobian), probability (random variables, distributions, Bayes, expectations), statistics (estimation, MLE/MAP, confidence intervals, hypothesis tests, bootstrap), optimization (gradient descent to convex duality), information theory (entropy, cross-entropy, KL, mutual information). Enough to read the math in a research paper.
- **PyTorch internals:** autograd, tensor strides, custom autograd.Function, hooks, mixed precision, torch.compile, profiling.
- **Transformers from scratch:** BPE, RoPE, attention variants (MHA/GQA), SwiGLU, RMSNorm, KV cache, sampling.
- **Pretraining:** data pipelines, scaling laws, FLOP/memory math, training stability, MoE.
- **Distributed training:** DDP, FSDP/ZeRO, tensor/pipeline parallelism (conceptual + small hands-on).
- **RL:** policy gradients, PPO, GAE, then LLM RL: RLHF, DPO, GRPO, RL from verifiable rewards, reward hacking.
- **Evals:** harnesses, contamination, error bars/statistics.
- **Inference and GPU:** roofline model, quantization, KV cache, speculative decoding, Triton kernels, FlashAttention.
- **Interpretability:** TransformerLens, probing, activation patching, sparse autoencoders.
- **Breadth:** ViT/CLIP and diffusion (DDPM). You already touched both; one week of refresh is enough.
- **Interview skills:** DSA (~190 problems), practical multi-part coding, ML coding drills, ML system design, behavioral and "why us" stories.

## Skip until Phase 1 is done (⟦2027-11-21|my⟧)

- More LangChain/LlamaIndex/agent-framework tutorials (your day job already covers these)
- More YOLO/CV project variety, Kaggle tabular competitions, TensorFlow/Keras
- Prompt-engineering courses and certificate collecting
- Reading every new paper on X. Read the few papers in this plan deeply
- Several courses at once
- GMAT and MBA prep (you'll plan the MBA yourself; the monthly non-AI videos build toward it)
- Writing CUDA C++ from scratch (Triton is enough for RE interviews; CUDA is a stretch goal)
`,
  },
  {
    id: "method",
    title: "3 · Learning method",
    icon: "🔬",
    md: `
# 3. How you learn: the component deep-dive method

You learn best by pulling a topic apart into components, going deep on each, then building a project. That's how good researchers work too, so the plan uses it for every topic:

\`\`\`
TOPIC
 ├─ 1. DECOMPOSE   → list every component (write it as a tree in your journal)
 ├─ 2. For EACH component:
 │     a. Intuition      – what problem does it solve? what breaks without it?
 │     b. Math by hand   – derive it on paper (forward + gradient), write the SHAPES
 │     c. From scratch   – NumPy or raw PyTorch, from a BLANK file, no copying
 │     d. Verify         – compare against the PyTorch/library reference (assert allclose)
 │     e. Break it       – remove it or change it; predict what happens FIRST, then run
 ├─ 3. ASSEMBLE    → combine components into the full system
 ├─ 4. PROJECT     → train/use it on real data; produce one plot that tells a story
 ├─ 5. TEACH       → README + LinkedIn/X post
 └─ 6. RETAIN      → 5–10 Anki cards; schedule a blank-file rebuild in 1 and 4 weeks
\`\`\`

## Using videos the right way (the iNeuron style, done right)

You learned the most from the iNeuron course: structured, teacher-led videos. Keep that. Videos weren't the problem. Stopping at "watch + code along" was. From now on a video is **step 1** of a topic, never the last step:

1. **Watch once** (1.25× is fine) with a paper notebook. Draw the component tree and the shapes. Don't code along.
2. **Within 24 hours:** close the video and rebuild from a blank file.
3. **Stuck for 20+ min?** Re-watch only that segment, close it again, continue.
4. **Only then** compare your code with the instructor's.

**Every week is a short path, not a playlist.** Each week page shows a handful of numbered steps: the math first, the course videos in order, the readings, this week's project, DSA and the Sunday self-check. Each video is marked **Concept** (watch with a paper notebook) or **Code-along** (editor open, type along), and a bar shows how the 20 hours split between theory and hands-on work. Only the core videos are on the week page; together they cover the week completely. Extra videos live in the **Depth library**, mapped to one concept each: **Fix** (when you're stuck on that concept, or missed its self-check question) or **Deepen** (to go further later). Don't go hunting on other channels; that's how "breadth without depth" starts again.

If a gap remains (one derivation or one idea still doesn't click), re-watch that segment, then ask the AI Tutor to explain just that sub-topic. Don't reach for a textbook.

| Level | Style | Channels | Use it for |
|---|---|---|---|
| 1. Intuition (your core) | Slow, whiteboard, from scratch: the NNFS style you loved | [[v:vizuara_channel]] · [[v:b3_linalg]] · [[v:sq_channel]] | First contact with every topic |
| 2. Build-along | Code from scratch, with the math | [[v:z2h]] · [[v:umar_channel]] · [[v:raschka_workshop]] | The main learning for each component |
| 3. University depth | Lectures and systems | [[v:cs336]] · [[v:abbeel]] · [[v:mit_18s096]] · [[v:gpumode_channel]] | Interview-level depth: systems, RL theory, scaling |

## Worked example: linear regression

| Component | Deep dive | From-scratch task | Break it |
|---|---|---|---|
| Model ŷ = Xw + b | Shapes: X (N×D), w (D×1), b (scalar, broadcast). Geometric view: a hyperplane, and Xw as a projection | Write predict(X, w, b) with a shape comment on every line | Get the shapes wrong on purpose (w as 1×D) and read the error |
| Loss MSE | Why squared? Maximizing the likelihood under Gaussian noise gives MSE exactly. Derive it | mse(y, ŷ) | Swap in MAE: what happens to outliers? |
| Gradient | Derive ∂L/∂w = (2/N)·Xᵀ(ŷ − y) by hand, then check the shape: Xᵀ is D×N, the residual is N×1, so the result is D×1 ✓ | grad(X, y, w, b), then a finite-difference gradient check | Use the wrong sign: watch the loss diverge |
| Closed form | Normal equation w = (XᵀX)⁻¹Xᵀy. When is XᵀX not invertible? Why lstsq/SVD instead of inv? | Implement both and compare | Add perfectly collinear features: inv fails, lstsq doesn't |
| Optimizer | GD vs SGD vs mini-batch; the learning rate and the condition number | Write all three | lr too high diverges, lr too low crawls. Plot both |
| Data | Feature scaling changes the loss surface (contour plot) | Standardize, compare convergence | Skip scaling: compare steps to converge |
| Evaluation | R², residual plots, train/test split, bias/variance | r2_score from scratch | Fit a degree-15 polynomial: overfitting |
| Project | Predict house prices (or a dataset from your Datasets/ folder) end-to-end with your library; compare against sklearn to 1e-6 | | |

Every topic in the plan gets this treatment: attention, Adam, PPO, LoRA, FlashAttention, SAEs.

## Paper replication protocol

Use this for every paper you replicate:

1. **Pass 1 (15 min):** abstract, figures, conclusion. Write down: which single figure or table will I reproduce?
2. **Before reading the method, invent your own (20 min):** read only the problem statement, then sketch how you would solve it. Compare with theirs afterwards. This trains the "make something new" muscle.
3. **Pass 2:** read the method. Build a component tree and a shape table (every tensor and its shape).
4. **Smallest version first:** tiny model, tiny data. Overfit a single batch (loss near 0) before anything else.
5. **Unit-test each component** against a reference implementation (official code, HF, or PyTorch) with torch.allclose.
6. **Scale up** to what fits on 12 GB. Log everything (Weights & Biases or TensorBoard).
7. **Compare with the paper.** Write down where and why your numbers differ.
8. **Run 2–3 ablations** the paper didn't run, or ran at larger scale.
9. **Write it up:** README with results, plots, what surprised you, and what you'd do with 100× compute.

## Fixing "I can't visualize a problem or build something of my own"

- **Shape-first:** draw the computation graph on paper with tensor shapes before coding. Comment shapes on every line (\`# (B, T, C)\`).
- **Predict, then run:** before every experiment, write the expected result in your journal. Being wrong is the lesson.
- **The 20-minute invention rule** (step 2 above), on every paper.
- **Daily "why" question:** while studying, write down one "why is it done this way?" and answer it with an experiment that weekend.
- **Unit 8 (the flagship) and Phase 2:** a small original research question that grows out of your own experiments.
`,
  },
  {
    id: "retention",
    title: "4 · Retention",
    icon: "🧠",
    md: `
# 4. Retention: so you don't forget it all again

| Habit | When | Time |
|---|---|---|
| **Anki spaced repetition** (shapes, derivations, "why X?", gotchas). Add 5–10 cards per study day. The Flashcards page on this site works too | Daily | 15 min |
| **Learning journal:** journal/⟦2027-01-04|y⟧-Wxx.md with what you learned, predictions vs results, open questions. The Journal page on this site saves per-week entries | Daily | 5 min |
| **Blank-file rebuild:** pick a component from 1 week ago and one from ~4 weeks ago; rebuild from an empty file, timed, no notes. Can't do it? Re-study it. (Dashboard suggests which ones) | Every Sunday | 1 hr |
| **Self-check:** 5 questions at the end of every week, out loud or on paper, no notes. A missed one shows its Fix videos and the week that teaches it | Every Sunday | 20 min |
| **Ship it:** one small post (one artifact, one plot, one surprise). The week's wrap-up page drafts it for you | Every Sunday | 40 min |
| **Unit exam:** in the first week of a unit, write 10 questions you should be able to answer by its end. In the review week, answer them closed-book | Every unit | 1.5 hrs |

## Repo layout (replaces the scattered notebooks)

\`\`\`
from-scratch-ml/                # units 1–2 monorepo; keeps growing
  math/  autograd/  nn/  optim/  tokenizers/  transformer/  rl/  kernels/  interp/
  tests/                        # every component has a test vs PyTorch
  journal/                      # weekly learning logs
  anki/                         # exported decks
\`\`\`

Separate repos for each replication/flagship (nice READMEs; these are your portfolio). The **starter kits** in this site's assignments/ folder drop straight into this layout.
`,
  },
  {
    id: "schedule",
    title: "5 · Weekly schedule",
    icon: "📅",
    md: `
# 5. Weekly schedule (20 hrs)

Pick one weekday slot and keep it fixed, e.g. 6:00–8:00 AM before work or 9:00–11:00 PM. Same time every day matters more than more hours.

| Day | Duration | What |
|---|---|---|
| Mon | 2 h | **Math first:** the week's math videos, then the problems by hand |
| Tue | 2 h | Course videos: Concept videos with a paper notebook, Code-along videos with the editor open |
| Wed | 2 h | Project, Level 1: from a blank file, until the kit's tests pass |
| Thu | 2 h | DSA: 2 timed problems + the week's flashcards |
| Fri | 2 h | The rest of the videos and the readings; rebuild what you watched from a blank file |
| Sat | 5 h | Project block: finish Level 1 (tests green, numbers in the README); Level 2 if you're on pace |
| Sun | 5 h | 1 h blank-file rebuild (1 and 4 weeks ago) · 2 h project · 1 h self-check + ship-it post · 1 h DSA and next week's plan |
| Daily | 15 min | Flashcards (not counted above) |
| Daily | 5 min | Journal (not counted) |
| Daily | 30 min | Non-AI video/podcast (separate leisure time: commute, gym, before sleep) |

**Total:** 20 h/week, plus about 50 minutes a day of habits.

**Interview season (weeks 47–60):** about 10 h a week of interviews, DSA, mocks and ML system design, and 10 h of Phase 2 (generative models and Bayesian ML), sized at half pace. When a loop is on, interviews win; the Phase 2 work waits.

**If a week goes badly** (work crunch, illness), protect only three things: **the math problems, the flashcards and the Saturday project block.** Skip everything else. Every unit ends with a review week: that's your buffer.

**Core vs Stretch:** each week has Core goals (must do) and Stretch goals (only if you're ahead). The weekly project has three levels: **Level 1** fits the week and counts toward progress; **Level 2** only if you're on pace; **Level 3** (portfolio grade) for the weeks you want employers to see. Fix and Deepen videos live in the Depth library: never skip Core for them.

## Rules for falling behind

- **The pace bar is the truth.** The home page compares your progress with the calendar and lists every past week you haven't finished. Clear the oldest one first.
- **Behind by 1 week:** use the unit's review week (the last week of every unit), drop Stretch items, project Levels 2 and 3, and Deepen videos.
- **Missed 2+ of a week's 5 self-check questions:** spend Friday on those concepts' Fix videos before the next week's new material. Don't move on with a hole in the math.
- **Behind by 2+ weeks:** cut breadth, not depth. The order to cut: week 24 (MoE + data pipelines: watch, skip the build) → week 39 (quantization/speculative decoding: watch only) → applied-track assignments your target labs don't test (see the Company loops page). **Never cut the math problems, or the GPT-2 (week 18), DPO (week 29), GRPO (weeks 32–34) or FlashAttention (week 38) replications.** Those four are the core of your portfolio.
- **Still behind in ⟦2027-10-11|My⟧:** keep the application dates. Shrink the flagship (weeks 44–46) to one clean experiment rather than slipping the interview season.
- **Phase 2:** the dates stay firm too. If you fall behind there, cut in this order: p2-classic (week 76) → the GNN week (75) → coding theory (week 71).
- **Don't start a new plan. Adjust this one.** (Your folder has six old plans; this time there's one.)
`,
  },
  {
    id: "hardware",
    title: "6 · Hardware",
    icon: "🖥️",
    md: `
# 6. Hardware notes: RTX 5060 Ti 12 GB

- It's a **Blackwell** card. Install a PyTorch build with **CUDA 12.8 or newer**; older builds don't support it. Check: \`torch.cuda.get_device_capability()\` and run a bf16 matmul.
- Use bf16 autocast, FlashAttention via \`F.scaled_dot_product_attention\`, gradient accumulation, and gradient checkpointing.

\`\`\`
import torch
print(torch.__version__, torch.version.cuda, torch.cuda.get_device_name(0))
print(torch.cuda.get_device_capability())      # Blackwell consumer = (12, 0)
a = torch.randn(4096, 4096, device="cuda", dtype=torch.bfloat16)
print((a @ a).float().abs().mean())            # should run without error
\`\`\`

| What | Fits on 12 GB? |
|---|---|
| Train GPT from scratch, 10M–124M params | ✅ (124M with bf16 + grad accumulation; ~0.5–1B tokens in overnight runs) |
| Full fine-tune of 0.5B model | ✅ (tight; use 8-bit Adam if needed) |
| LoRA/QLoRA on 1.5B–7B | ✅ (7B only with 4-bit QLoRA, short sequences) |
| GRPO on Qwen 0.5B–1.5B with LoRA | ✅ (small group sizes, short completions) |
| SAEs on GPT-2 small / Pythia-160M activations | ✅ |
| Triton kernels | ✅ |
| Multi-GPU DDP/FSDP | ❌ locally → use Kaggle's free 2×T4 (free weekly GPU quota). Enough to learn DDP/FSDP; no rented GPUs needed |
`,
  },
  {
    id: "interview",
    title: "9 · Interview track",
    icon: "💼",
    md: `
# 9. Interview-prep track (runs alongside every week)

## A. DSA: ~180 problems by the interview season

You're comfortable with arrays, hashmaps, and two pointers. Build up from there using the NeetCode 150 order, then Google/Meta company-tagged problems. Every problem, with its LeetCode link and a NeetCode video link, is on the **DSA** page.

Videos: [[v:neetcode_150]] (watch only after your 25-min attempt) · [[v:striver_channel]] for the patterns you already started (recursion, DP, trees).

| Unit | Topics | # | Total |
|---|---|---|---|
| 1 (weeks 1–7) | Arrays/hashing, two pointers, sliding window, stack, binary search | 25 | 25 |
| 2 (weeks 8–13) | Binary search, linked lists, trees (DFS, BFS, BST) | 25 | 50 |
| 3 (weeks 14–19) | BST, heaps, graphs on grids | 20 | 70 |
| 4 (weeks 20–25) | Backtracking, DP 1D, DP 2D | 25 | 95 |
| 5 (weeks 26–31) | DP 2D (hard), advanced graphs (Dijkstra, MST, topo sort), union-find | 25 | 120 |
| 6 (weeks 32–36) | Intervals, tries, greedy, math and geometry | 14 | 134 |
| 7 (weeks 37–43) | Greedy, bit manipulation, company-tagged sets (Meta-style 2 in 45 min, Google-style) | 28 | 162 |
| 8 (weeks 44–46) | Company-tagged + timed mocks | 15 | 177 |
| 9 (interview season) | Company-tagged + mocks, daily | 5 + mocks | 182+ |
| 10–12 (Phase 2) | Maintenance: 3 problems a week from your redo list | — | — |

**DSA method:** for each pattern, learn the template → solve 3 problems → write the *pattern* (not the solution) on an Anki card → re-solve one problem from a blank file 1 week later. If stuck for 25 min, read the solution, close it, re-implement it, and add it to the "redo in 7 days" list (the DSA page tracks this for you).

## B. Practical coding (OpenAI/Anthropic style): from week 33

Multi-part problems where requirements arrive in stages, in 60–90 min, with clean OOP and tests. All of them are on the **Drills** page with staged requirements. Rule: write tests as you go; talk out loud; refactor between stages. Two starter kits test you the same way, both in week 33: the **practical-coding kit** (a 4-level online-assessment problem, a spreadsheet, resumable iterators, an expiring-credits ledger) and the **concurrency kit** (blocking queue, lock ordering, an asyncio crawler, profiler traces).

Video: [[v:arjancodes]]: clean Python design, OOP, dataclasses, pytest. This is the code quality OpenAI/Anthropic practical rounds look for.

## C. ML coding drills: one a week from a blank file, timed, once its week arrives

All 27 ML coding drills are on the **Drills** page with a built-in timer. Each drill shows the week it unlocks. For the "find the bugs in this training code" round, do the **bug-hunt kit** (week 17): 14 silent bugs in a GPT training script. After each timed attempt, compare with [[v:umar_channel]]'s from-scratch coding videos to see a clean reference implementation.

## D. ML fundamentals Q&A: Anki deck from unit 2

Bias/variance, regularization, why Adam over SGD, BatchNorm vs LayerNorm, vanishing gradients, why residuals, attention complexity, why √d, RoPE, KV cache, scaling laws, MoE tradeoffs, RLHF vs DPO, reward hacking, eval pitfalls, overfitting a batch as a debug tool. Also reuse your LLM INTERVIEW QUESTIONS.ipynb, turned into cards. The **Flashcards** page ships with a starter deck of these.

For Google DeepMind's quiz-style rounds, add the **Math**, **Probability** and **Classical ML** flashcard decks and the probability kit (week 7: MLE, sampling, bootstrap, KL, EM).

Video: [[v:sq_channel]] for 10-minute refreshers before interviews (bias/variance, regularization, ROC/AUC, PCA, cross-entropy).

## E. ML system design: from unit 7, daily in the interview season

**Framework:** requirements → data → model → training infra → eval → serving → monitoring → cost.

Practice 8 designs: LLM inference service, RLHF/RL training pipeline, eval platform, pretraining data pipeline, RAG at scale (your strength), a content moderation classifier, a recommendation feed (Meta), a distributed checkpointing system. (Templates on the **Drills** page.)

The Drills page also has 17 structured designs with answer keys, including ads click prediction, people you may know and a 70B pretraining run on thousands of GPUs. Week 48 is a system-design marathon. For Meta, do the recommendation kit (week 56) before the ranking designs.

Videos: [[v:hello_interview]] (system-design interview frameworks; apply the same structure to ML designs) · [[v:exponent_mlsd]].

## F. Behavioral + mission

- 8 STAR stories (started in unit 6, ⟦2027-08-09|my⟧) with numbers from Wells Fargo
- "Why Anthropic / OpenAI / GDM / Meta": one page each, referencing their recent papers/products and your related project
- **AI safety literacy** (essential for Anthropic): read Anthropic's [Core Views on AI Safety](https://www.anthropic.com/news/core-views-on-ai-safety) and its [Responsible Scaling Policy](https://www.anthropic.com/news/announcing-our-updated-responsible-scaling-policy), the [Constitutional AI paper](https://arxiv.org/abs/2212.08073), and a few [Alignment Science blog](https://alignment.anthropic.com) posts; form your own views
- **Writing:** your weekly posts and READMEs double as writing samples
- **Per company:** the Company loops page lists what each lab's behavioral or values round looks for, plus lab-context videos to watch before each loop

Video: [[v:ugvHCXCOmm4]] before any Anthropic loop.
`,
  },
  {
    id: "applications",
    title: "10 · Applications",
    icon: "📨",
    md: `
# 10. Application strategy (units 7–9)

| When | Action |
|---|---|
| Units 1–6 (⟦2027-01-04~2027-09-12|rm⟧) | Build in public: one post every Sunday. Comment thoughtfully on posts by people at target labs. Join the [EleutherAI](https://discord.gg/eleutherai) and [GPU MODE](https://discord.gg/gpumode) Discords; help others |
| Unit 5 (⟦2027-07-15|my⟧) | 3–5 "practice" applications at AI startups/labs for interview reps |
| Unit 6 (⟦2027-08-09~2027-09-12|rn⟧) | Resume + portfolio page done; STAR stories drafted. Target list: GDM/Google Research (Bangalore + London + US), Meta (MSL/FAIR/GenAI), OpenAI, Anthropic (Bengaluru applied roles + RE roles anywhere they sponsor); add ~10 strong second-tier labs/startups. Ask for referrals (a referral with a link to a specific repo is much stronger than a cold application) |
| Weeks 37–40 (⟦2027-09-13~2027-10-10|rn⟧) | Wave 1: second-tier labs and startups, so you're warmed up |
| Weeks 41–43 (⟦2027-10-11~2027-10-31|rn⟧) | Wave 2: the frontier labs, with the GPT-2, DPO, GRPO and FlashAttention repos linked |
| Unit 8 (⟦2027-11-01~2027-11-21|rn⟧) | Ship flagship v1; send it to your referrers and recruiters as an update |
| Interview season (⟦2027-11-22~2028-02-27|r⟧) | Loops. Expect 4–8 weeks per company (Anthropic reports range from 1 to 4 months) |
| Ongoing | Watch [Anthropic Fellows](https://alignment.anthropic.com/2025/anthropic-fellows-program-2026) (ML Systems & RL) and [MATS](https://www.matsprogram.org) cohorts; apply when they open |
| Phase 2 (⟦2028-03-01~2028-07-02|mrs⟧) | No offer yet? A second wave about 6 months later, with deep RL, theory and flagship v2 on the resume |

**Resume headline:** "AI Engineer (3 yrs, GenAI in production at Wells Fargo) · reproduced GPT-2, Chinchilla scaling laws, DPO, R1-Zero GRPO, FlashAttention (Triton), SAEs from scratch", with one line per repo and a number in each.

## Careers pages

- [Google DeepMind careers](https://deepmind.google/about/careers/) · [Google careers](https://www.google.com/about/careers/applications/)
- [Meta careers](https://www.metacareers.com)
- [OpenAI careers](https://openai.com/careers)
- [Anthropic careers](https://www.anthropic.com/careers)

The **Applications** tracker on this page lets you log every application, its stage, and next step (saved in your browser).
`,
  },
  {
    id: "masters",
    title: "12 · Masters mapping",
    icon: "🎓",
    md: `
# 12. "Masters-level AI" without the degree

This plan covers roughly the content of a strong AI master's:

| University course | Where it's covered |
|---|---|
| Math for ML (linear algebra, calculus, probability, statistics, optimization) | Units 1–2, then the math-first part of every week |
| Deep Learning (Stanford CS230/CS231n-level foundations) | Units 1–2 |
| NLP with Deep Learning (CS224N) + LM from scratch (CS336) | Units 3–4 |
| Large-scale ML systems | Units 4 and 7 |
| Reinforcement Learning (CS234/CS285) | Units 5–6, then deep RL in unit 10 |
| Generative models (VAEs, flows, GANs, diffusion) and Bayesian ML | Unit 9 (interview season) |
| Interpretability/safety | Unit 7 |
| Learning theory, convex optimization, information theory | Unit 11 |
| SSMs, self-supervised learning, graph networks, classical ML | Unit 12 |
| Research thesis | Unit 8 flagship, v2 in the interview season |

**On online degrees:** for an online MS in AI/CS (e.g., Georgia Tech OMSCS, UT Austin's online MSAI), check current costs and deadlines on the program sites; they change. **Don't start one during this plan:** it would take 15–20 hrs/week, which is your entire budget. Revisit after ⟦2028-07-02|My⟧. The portfolio from this plan matters more to frontier labs than the credential.
`,
  },
  {
    id: "resources",
    title: "14 · Resources",
    icon: "🔗",
    md: `
# 14. Key resources (links)

## Learning (code + sites)

- 3Blue1Brown: https://www.3blue1brown.com/topics/linear-algebra
- Karpathy, Neural Networks: Zero to Hero: https://karpathy.ai/zero-to-hero.html · micrograd: https://github.com/karpathy/micrograd · build-nanogpt: https://github.com/karpathy/build-nanogpt · nanochat: https://github.com/karpathy/nanochat
- Stanford CS336: https://cs336.stanford.edu · assignments: https://github.com/stanford-cs336
- modded-nanogpt: https://github.com/KellerJordan/modded-nanogpt
- CleanRL: https://github.com/vwxyzjn/cleanrl
- TRL: https://huggingface.co/docs/trl · TinyZero: https://github.com/Jiayi-Pan/TinyZero
- Inspect evals: https://inspect.aisi.org.uk
- Triton tutorials: https://triton-lang.org/main/getting-started/tutorials/index.html
- GPU MODE lectures: https://github.com/gpu-mode/lectures
- ARENA: https://arena.education · TransformerLens: https://github.com/TransformerLensOrg/TransformerLens · Transformer Circuits: https://transformer-circuits.pub
- NeetCode: https://neetcode.io · Anki: https://apps.ankiweb.net
- Datasets you'll use: [TinyStories](https://huggingface.co/datasets/roneneldan/TinyStories) · [FineWeb-Edu](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu) · [GSM8K](https://huggingface.co/datasets/openai/gsm8k) · [Countdown (TinyZero)](https://huggingface.co/datasets/Jiayi-Pan/Countdown-Tasks-3to4) · [HellaSwag](https://huggingface.co/datasets/Rowan/hellaswag)
- Free GPUs: [Kaggle notebooks (2×T4)](https://www.kaggle.com/code)

Every video in the course is on the **Course** page (week by week, in order) and the **Library** page (searchable, by channel and topic). Channels and playlists for browsing are on the Library page too.

## Vizuara: your core teacher

Vizuara's free YouTube series are the first stop for almost every topic in units 1–6: Foundations for ML (linear algebra, calculus, probability, optimization), Machine Learning: Teach by Doing (regression, logistic regression, CNNs), Computer Vision from Scratch, Build DeepSeek from Scratch (MoE, MLA), Reasoning LLMs from Scratch (RL, PPO, GRPO), Transformers for Vision and Multimodal LLMs, DSA in Python, and the AI mental-model series. About 370 of the course's videos are Vizuara's, 118 of them core. They're slow, whiteboard-first and code everything from scratch: the same style as the neural-networks series you restart from lecture 1 in week 1. Karpathy and Umar Jamil then build the same thing at full speed, and CS336 / GPU MODE add the systems depth RE interviews test.

**LLM from scratch (weeks 14–18, 28):** Sebastian Raschka's free *Build an LLM from Scratch* series, chapters 2–7 in order, with Karpathy (tokenizer, GPT, GPT-2) and Umar Jamil (LLaMA 2 in code). Vizuara's Building LLMs lectures are no longer used: 21 of them became members-only on YouTube.

The free videos are enough. Don't buy the paid bootcamps during this plan (the research bootcamp is ₹95,000–1,25,000; reviews are almost all self-reported, and Vizuara's own pages say there's no job guarantee). This site already gives you the structure, the assignments and the projects.

## Hiring research behind this plan (late 2026)

- Anthropic interview process: https://www.educative.io/guide/anthropic-interview-process · https://www.techinterview.org/companies/anthropic/ · https://interviewing.io/anthropic-interview-questions
- OpenAI interview process: https://www.educative.io/guide/openai-interview-process · https://www.tryexponent.com/guides/openai-research-engineer-interview-guide
- Google DeepMind candidate reports (Glassdoor): https://www.glassdoor.com/Interview/Google-DeepMind-Interview-E1596815-RVW87312414.htm
- In-demand skills: https://dev.to/tattootryon/what-46000-open-ai-jobs-actually-ask-for-in-late-2026-and-why-we-wrote-triton-flashattention-from-6b1 · https://journalbybabaji.substack.com/p/i-analyzed-anthropics-entire-job · https://www.herohunt.ai/blog/recruiting-ai-ml-engineers-2026-insider-guide/
- Anthropic Bengaluru office: https://www.anthropic.com/news/bengaluru-office-partnerships-across-india
- Anthropic Fellows Program: https://alignment.anthropic.com/2025/anthropic-fellows-program-2026 · https://builtin.com/articles/anthropic-fellows-program
- Vizuara: https://vizuara.ai/courses/ · DeepSeek-From-Scratch code: https://github.com/VizuaraAI/DeepSeek-From-Scratch · research bootcamp pricing: https://inference-research.vizuara.ai/
- The Thinking Game free on YouTube: https://blog.google/technology/google-deepmind/the-thinking-game/ · https://www.engadget.com/ai/you-can-now-watch-a-google-deepmind-doc-for-free-184911659.html
- Chris Voss at Talks at Google: https://talksatgoogle.libsyn.com/ep47-chris-voss-never-split-the-difference · Rumelt LSE lecture: https://www.lse.ac.uk/lse-player/good-strategy-bad-strategy-the-difference-and-why-it-matters · Josh Kaufman interviews: https://joshkaufman.net/appearances/

Most interview-process details come from candidate reports and prep sites, not official sources, and loops differ by team. Re-check each posting and recruiter brief when you apply in ⟦2027-09-13|My⟧. The field moves fast: in unit 6 (⟦2027-08-09|my⟧), spend one hour checking what's new in post-training/RL (new GRPO variants etc.) and adjust units 7–9 if needed.
`,
  },
];

/* Section 11: non-AI learning, one theme a month (~30 min/day). */
PLAN.nonAI = [
  { m: 1, theme: "Money & behavior", videos: ["dalio", "housel"], why: "Easy start to build the habit; how people actually behave with money", extract: "Your personal money rules (1 page)" },
  { m: 2, theme: "MBA core", videos: ["kaufman", "damodaran"], why: "The MBA's core mental models, then real finance from an NYU professor (Damodaran: one lecture a week, ⟦M2~M5|mro⟧)", extract: "20 business concepts as Anki cards" },
  { m: 3, theme: "Chips, war & tech", videos: ["acquired_tsmc", "acquired_nvidia", "asianometry", "chipwar"], why: "Why GPUs and compute decide AI; the same month you train GPT-2", extract: "Map of the semiconductor supply chain" },
  { m: 4, theme: "History of money & finance", videos: ["shiller"], why: "You work in a bank: connect it to your job (lectures on banks, bonds, insurance and crises)", extract: "Timeline of financial crises" },
  { m: 5, theme: "Business case studies", videos: ["acquired_costco", "acquired_microsoft", "buffett_uf"], why: "MBA-style case thinking and capital allocation", extract: "One-page case write-up per company" },
  { m: 6, theme: "How great research works", videos: ["hamming_you", "hamming_learning"], why: "Research taste and how to pick problems; good preparation for research-culture interviews", extract: "\"What makes research great\" notes" },
  { m: 7, theme: "The AI labs", videos: ["thinking_game", "alphago"], why: "The story of the labs, watched just before you apply", extract: "Your \"why this lab\" and \"views on AI's future\" notes" },
  { m: 8, theme: "Negotiation & communication", videos: ["voss", "voss_huberman"], why: "Just before offers", extract: "Negotiation script for your offers" },
  { m: 9, theme: "Strategy", videos: ["rumelt"], why: "The core of MBA strategy courses; useful for clear thinking", extract: "Apply the \"kernel\" (diagnosis, policy, actions) to your own career" },
  { m: 10, theme: "War & geopolitics", videos: ["allison", "perun"], why: "US–China rivalry and why it matters for AI policy", extract: "Essay: what this means for AI" },
];
PLAN.nonAInotes = `
**Method:** 30 min/day (commute, gym, before sleep). Same rule as the AI videos: watch, then close it and write. At the end of each month, a 1-page summary in journal/non-ai/ with "3 ideas I'll apply" + 5 Anki cards. Optional: one LinkedIn post per theme. Non-tech posts help show you as a well-rounded person.

**⟦M11~2028-07-02|mr⟧:** the interview season and Phase 2 have no set theme. Repeat the theme that helped most, or use the swap-ins.

**Swap-ins any month:** more [[v:acquired_channel]] episodes · Talks at Google · [[v:dwarkesh_channel]] history/economics episodes · Open Yale Courses and MIT OpenCourseWare history lectures.

**Books:** none required. If a theme really grabs you, the book behind it (The Psychology of Money, The Personal MBA, Chip War, Never Split the Difference, Good Strategy/Bad Strategy, …) is an optional extra, never a requirement.
`;

/* Section 13: scorecard targets, one row per unit. dsa = cumulative problems solved by the unit's end. */
PLAN.scorecard = [
  { u: 1, repo: "from-scratch-ml (v1) + math kits 1–2", paper: "—", dsa: 25 },
  { u: 2, repo: "from-scratch-ml (v2)", paper: "—", dsa: 50 },
  { u: 3, repo: "gpt2-from-scratch", paper: "GPT-2 124M", dsa: 70 },
  { u: 4, repo: "scaling-laws-mini", paper: "Chinchilla (mini)", dsa: 95 },
  { u: 5, repo: "rl-from-scratch, dpo-from-scratch", paper: "DPO", dsa: 120 },
  { u: 6, repo: "grpo-reasoning-small", paper: "R1-Zero (mini)", dsa: 134 },
  { u: 7, repo: "triton-flashattention, sae-gpt2", paper: "FlashAttention fwd + Towards Monosemanticity (mini)", dsa: 162 },
  { u: 8, repo: "flagship v1", paper: "(original)", dsa: 177 },
  { u: 9, repo: "flagship v2 + generative/Bayesian kits", paper: "VAE + DDPM", dsa: 182 },
  { u: 10, repo: "deep-rl-from-scratch", paper: "DQN (small)", dsa: 182 },
  { u: 11, repo: "theory notes + convex/duality kits", paper: "—", dsa: 182 },
  { u: 12, repo: "ssm-ssl-gnn-from-scratch", paper: "S4D / SimCLR (mini)", dsa: 182 },
];

PLAN.flagships = [
  { spike: "Post-training/RL", idea: "Does GRPO generalize from Countdown to unseen arithmetic? An ablation study of reward shaping in sub-1B models" },
  { spike: "Pretraining", idea: "Muon vs AdamW scaling-law comparison from 5M to 150M params" },
  { spike: "Inference/GPU", idea: "A Triton fused kernel for X with a benchmark suite and an upstream PR" },
  { spike: "Interp", idea: "What features does RL fine-tuning change? SAE diffing before vs after GRPO (combines two domains; strong for Anthropic)" },
];
