/* Video library: the single source of truth for every YouTube link on the site.
 *
 * Fields:
 *   t  title            c  channel / speaker
 *   u  direct YouTube URL (video, playlist or channel). Optional.
 *   q  YouTube search query used for the always-available "Search" fallback link.
 *   k  kind: "video" | "playlist" | "channel" | "talk"
 *   len  approximate length (optional)
 *
 * Every entry gets a Search link built from q, so even if a direct link ever moves,
 * you are one click away from the right video. The "Check YouTube links" GitHub
 * Action (scripts/check_links.mjs) verifies every direct link weekly.
 *
 * Reference a video anywhere in markdown content as [[v:key]].
 */
window.PLAN = window.PLAN || {};

const YT = (id) => "https://www.youtube.com/watch?v=" + id;
const PL = (id) => "https://www.youtube.com/playlist?list=" + id;
const CH = (h) => "https://www.youtube.com/@" + h;

PLAN.videos = {
  /* ---------- Setup / big picture ---------- */
  karpathy_deepdive: { t: "Deep Dive into LLMs like ChatGPT", c: "Andrej Karpathy", u: YT("7xTGNNLPyMI"), q: "Karpathy Deep Dive into LLMs like ChatGPT", k: "video", len: "3h31m" },
  karpathy_channel: { t: "Andrej Karpathy (channel)", c: "Andrej Karpathy", u: CH("AndrejKarpathy"), q: "Andrej Karpathy", k: "channel" },

  /* ---------- 3Blue1Brown ---------- */
  b3_linalg: { t: "Essence of Linear Algebra (playlist)", c: "3Blue1Brown", u: PL("PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab"), q: "3Blue1Brown Essence of linear algebra", k: "playlist" },
  b3_calc: { t: "Essence of Calculus (playlist)", c: "3Blue1Brown", u: PL("PLZHQObOWTQDMsr9K-rj53DwVRMYO3t5Yr"), q: "3Blue1Brown Essence of calculus", k: "playlist" },
  b3_attention: { t: "Attention in transformers, step-by-step", c: "3Blue1Brown", u: YT("eMlx5fFNoYc"), q: "3Blue1Brown Attention in transformers visually explained", k: "video", len: "26m" },
  b3_facts: { t: "How might LLMs store facts", c: "3Blue1Brown", u: YT("9-Jl0dxWQs8"), q: "3Blue1Brown How might LLMs store facts", k: "video", len: "23m" },
  b3_nn: { t: "Neural networks (playlist)", c: "3Blue1Brown", u: PL("PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi"), q: "3Blue1Brown neural networks playlist", k: "playlist" },

  /* ---------- Karpathy: Zero to Hero ---------- */
  z2h: { t: "Neural Networks: Zero to Hero (playlist)", c: "Andrej Karpathy", u: PL("PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ"), q: "Karpathy Neural Networks Zero to Hero", k: "playlist" },
  micrograd: { t: "The spelled-out intro to neural networks and backpropagation: building micrograd", c: "Andrej Karpathy", u: YT("VMj-3S1tku0"), q: "Karpathy building micrograd", k: "video", len: "2h25m" },
  makemore1: { t: "makemore Part 1: bigram language model", c: "Andrej Karpathy", u: YT("PaCmpygFfXo"), q: "Karpathy makemore part 1 bigram", k: "video", len: "1h57m" },
  makemore2: { t: "makemore Part 2: MLP", c: "Andrej Karpathy", u: YT("TCH_1BHY58I"), q: "Karpathy makemore part 2 MLP", k: "video", len: "1h15m" },
  makemore3: { t: "makemore Part 3: Activations & Gradients, BatchNorm", c: "Andrej Karpathy", u: YT("P6sfmUTpUmc"), q: "Karpathy makemore part 3 activations gradients batchnorm", k: "video", len: "1h55m" },
  makemore4: { t: "makemore Part 4: Becoming a Backprop Ninja", c: "Andrej Karpathy", u: YT("q8SA3rM6ckI"), q: "Karpathy becoming a backprop ninja", k: "video", len: "1h55m" },
  makemore5: { t: "makemore Part 5: Building a WaveNet", c: "Andrej Karpathy", u: YT("t3YJ5hKiMQ0"), q: "Karpathy makemore part 5 wavenet", k: "video", len: "56m" },
  buildgpt: { t: "Let's build GPT: from scratch, in code, spelled out", c: "Andrej Karpathy", u: YT("kCc8FmEb1nY"), q: "Karpathy Let's build GPT from scratch in code spelled out", k: "video", len: "1h56m" },
  tokenizer: { t: "Let's build the GPT Tokenizer", c: "Andrej Karpathy", u: YT("zduSFxRajkE"), q: "Karpathy Let's build the GPT Tokenizer", k: "video", len: "2h13m" },
  gpt2: { t: "Let's reproduce GPT-2 (124M)", c: "Andrej Karpathy", u: YT("l8pRSuU81PU"), q: "Karpathy Let's reproduce GPT-2 124M", k: "video", len: "4h01m" },

  /* ---------- Intuition channels ---------- */
  campusx_100: { t: "100 Days of Machine Learning (playlist): linear regression videos", c: "CampusX (Nitish Singh)", u: PL("PLKnIA16_Rmvbr7zKYQuBfsVkjoLcJgxHH"), q: "CampusX 100 days of machine learning simple linear regression", k: "playlist" },
  campusx_channel: { t: "CampusX (channel)", c: "CampusX", u: CH("campusx-official"), q: "CampusX", k: "channel" },
  sq_gd: { t: "Gradient Descent, Step-by-Step", c: "StatQuest", u: YT("sDv4f4s2SB8"), q: "StatQuest Gradient Descent Step-by-Step", k: "video", len: "23m" },
  sq_chain: { t: "The Chain Rule", c: "StatQuest", u: YT("wl1myxrtQHQ"), q: "StatQuest The Chain Rule", k: "video", len: "18m" },
  sq_mle: { t: "Maximum Likelihood, clearly explained", c: "StatQuest", u: YT("XepXtl9YKwc"), q: "StatQuest Maximum Likelihood clearly explained", k: "video", len: "7m" },
  sq_logreg: { t: "Logistic Regression (playlist)", c: "StatQuest", u: PL("PLblh5JKOoLUKxzEP5HA2d-Li7IJkHfXSe"), q: "StatQuest logistic regression", k: "playlist" },
  sq_ce: { t: "Neural Networks Part 6: Cross Entropy", c: "StatQuest", u: YT("6ArSys5qHAU"), q: "StatQuest Neural Networks Part 6 Cross Entropy", k: "video", len: "10m" },
  sq_channel: { t: "StatQuest (channel): bias/variance, regularization, ROC/AUC, PCA refreshers", c: "StatQuest with Josh Starmer", u: CH("statquest"), q: "StatQuest", k: "channel" },
  vizuara_llm: { t: "Building LLMs from Scratch (playlist)", c: "Vizuara", u: PL("PLPTV0NXA_ZSgsLAr8YCgCwhPIJNNtexWu"), q: "Vizuara Building LLMs from scratch playlist", k: "playlist" },
  vizuara_deepseek: { t: "Build DeepSeek from Scratch (playlist): MoE + MLA lectures", c: "Vizuara", q: "Vizuara Build DeepSeek from Scratch mixture of experts", k: "playlist" },
  vizuara_channel: { t: "Vizuara (channel)", c: "Vizuara", u: CH("vizuara"), q: "Vizuara AI", k: "channel" },

  /* ---------- University depth ---------- */
  mit_18s096: { t: "Matrix Calculus for Machine Learning and Beyond (18.S096, IAP 2023)", c: "MIT OpenCourseWare (Edelman & Johnson)", u: PL("PLUl4u3cNGP62EaLLH92E_VCN4izBKK6OE"), q: "MIT 18.S096 Matrix Calculus for Machine Learning and Beyond", k: "playlist" },
  mit_1806: { t: "MIT 18.06 Linear Algebra (Gilbert Strang): gap-filler", c: "MIT OpenCourseWare", u: PL("PL49CF3715CB9EF31D"), q: "MIT 18.06 Linear Algebra Gilbert Strang", k: "playlist" },
  ng_c2: { t: "Improving Deep Neural Networks (Course 2)", c: "DeepLearning.AI (Andrew Ng)", u: PL("PLkDaE6sCZn6Hn0vK8co82zjQtt3T2Nkqc"), q: "Andrew Ng Improving Deep Neural Networks hyperparameter tuning regularization optimization", k: "playlist" },
  ng_init: { t: "Vanishing/Exploding Gradients + Weight Initialization (C2W1)", c: "DeepLearning.AI (Andrew Ng)", q: "Andrew Ng vanishing exploding gradients weight initialization deep networks C2W1", k: "video" },
  ng_adam: { t: "Momentum, RMSprop, Adam, Learning-rate decay (C2W2)", c: "DeepLearning.AI (Andrew Ng)", q: "Andrew Ng Adam optimization algorithm C2W2", k: "video" },
  cs231n: { t: "CS231n (2017): Training Neural Networks I & II", c: "Stanford University School of Engineering", u: PL("PL3FW7Lu3i5JvHM8ljYj-zLfQRF3EO8sYv"), q: "CS231n 2017 Lecture 6 Training Neural Networks", k: "playlist" },
  brunton_svd: { t: "Singular Value Decomposition (SVD) series + PCA", c: "Steve Brunton", u: PL("PLMrJAkhIeNNSVjnsviglFoY2nXildDCcv"), q: "Steve Brunton singular value decomposition SVD overview", k: "playlist" },
  cs336: { t: "Stanford CS336: Language Modeling from Scratch (lectures playlist)", c: "Stanford Online", u: PL("PLoROMvodv4rOY23Y0BoGoBGgQ1zmU_MT_"), q: "Stanford CS336 Language Modeling from Scratch lecture", k: "playlist" },
  cs336_resource: { t: "CS336 Lecture 2: PyTorch, resource accounting", c: "Stanford Online", q: "Stanford CS336 lecture 2 pytorch resource accounting", k: "video" },
  cs336_arch: { t: "CS336 Lecture 3: Architectures, hyperparameters", c: "Stanford Online", q: "Stanford CS336 lecture 3 architectures hyperparameters", k: "video" },
  cs336_gpus: { t: "CS336 Lecture 5: GPUs", c: "Stanford Online", q: "Stanford CS336 lecture 5 GPUs", k: "video" },
  cs336_scaling: { t: "CS336 Lectures 9 & 11: Scaling laws", c: "Stanford Online", q: "Stanford CS336 scaling laws lecture", k: "video" },
  cs336_parallel: { t: "CS336 Lectures 7–8: Parallelism", c: "Stanford Online", q: "Stanford CS336 parallelism lecture", k: "video" },
  cs336_rl: { t: "CS336 Lectures 15–17: Alignment, SFT/RLHF, RL (GRPO)", c: "Stanford Online", q: "Stanford CS336 alignment RL lecture", k: "video" },
  cs336_eval: { t: "CS336 Lecture 12: Evaluation", c: "Stanford Online", q: "Stanford CS336 lecture 12 evaluation", k: "video" },
  silver: { t: "UCL Course on RL (David Silver): gap-filler", c: "Google DeepMind", u: PL("PLqYmG7hTraZDM-OYHWgPebj2MfCFzFObQ"), q: "David Silver RL course lecture 1", k: "playlist" },
  cs285: { t: "Berkeley CS285 Deep RL (Sergey Levine): policy gradients & actor-critic", c: "RAIL / Sergey Levine", u: PL("PL_iWQOsE6TfVYGEGiAOMaOzzv41Jfm_Ps"), q: "CS285 policy gradients Sergey Levine", k: "playlist" },
  abbeel: { t: "Foundations of Deep RL (6-lecture series)", c: "Pieter Abbeel", u: PL("PLwRJQ4m4UJjNymuBM9RdmB3Z9N5-0IlY0"), q: "Pieter Abbeel Foundations of Deep RL lecture 3 policy gradients", k: "playlist" },
  mutual_rl: { t: "RL By The Book (series)", c: "Mutual Information", u: PL("PLzvYlJMoZ02Dxtwe-MmH4nOB5jYlMGBjr"), q: "Mutual Information Reinforcement Learning by the book", k: "playlist" },

  /* ---------- Umar Jamil ---------- */
  umar_channel: { t: "Umar Jamil (channel)", c: "Umar Jamil", u: CH("umarjamilai"), q: "Umar Jamil", k: "channel" },
  umar_transformer: { t: "Coding a Transformer from scratch on PyTorch", c: "Umar Jamil", u: YT("ISNdQcPhsts"), q: "Umar Jamil Coding a Transformer from scratch on PyTorch", k: "video" },
  umar_llama: { t: "LLaMA explained: KV-Cache, RoPE, RMS Norm, GQA, SwiGLU", c: "Umar Jamil", u: YT("Mn_9W1nCFLo"), q: "Umar Jamil LLaMA explained KV-Cache Rotary Positional Embedding RMS Norm Grouped Query Attention SwiGLU", k: "video", len: "1h10m" },
  umar_lora: { t: "LoRA explained (and a bit about precision and quantization) + code", c: "Umar Jamil", u: YT("PXWYUTMt-AU"), q: "Umar Jamil LoRA explained PyTorch code from scratch", k: "video" },
  umar_dpo: { t: "Direct Preference Optimization (DPO) explained: Bradley-Terry, log probs, math", c: "Umar Jamil", u: YT("hvGa5Mba4c8"), q: "Umar Jamil Direct Preference Optimization DPO explained", k: "video" },
  umar_rlhf: { t: "Reinforcement Learning from Human Feedback explained with math derivations and the PyTorch code", c: "Umar Jamil", u: YT("qGyFrqc34yc"), q: "Umar Jamil Reinforcement Learning from Human Feedback explained math derivations PyTorch", k: "video", len: "2h15m" },
  umar_quant: { t: "Quantization explained with PyTorch: PTQ, QAT, absmax, zero-point", c: "Umar Jamil", u: YT("0VdNflU08yA"), q: "Umar Jamil Quantization explained with PyTorch", k: "video" },
  umar_dist: { t: "Distributed Training with PyTorch: complete tutorial with cloud infrastructure and code", c: "Umar Jamil", u: YT("toUSzwR0EV8"), q: "Umar Jamil Distributed Training with PyTorch complete tutorial", k: "video" },
  umar_flash: { t: "Flash Attention derived and coded from first principles with Triton", c: "Umar Jamil", u: YT("zy8ChVd_oTM"), q: "Umar Jamil Flash Attention derived and coded from first principles with Triton", k: "video", len: "7h" },
  umar_vlm: { t: "Coding a Multimodal (Vision) Language Model from scratch (PaliGemma: SigLIP/ViT part)", c: "Umar Jamil", u: YT("vAmKB7iPkWw"), q: "Umar Jamil Coding a Multimodal Vision Language Model from scratch", k: "video" },

  /* ---------- Other build-along ---------- */
  raschka_workshop: { t: "Building LLMs from the Ground Up: A 3-hour Coding Workshop", c: "Sebastian Raschka", u: YT("quh7z1q7-uc"), q: "Sebastian Raschka Building LLMs from the Ground Up 3-hour coding workshop", k: "video", len: "2h45m" },
  gpumode_l1: { t: "Lecture 1: How to profile CUDA kernels in PyTorch", c: "GPU MODE", u: YT("LuhJEEJQgUM"), q: "GPU MODE Lecture 1 How to profile CUDA kernels in PyTorch", k: "video" },
  gpumode_channel: { t: "GPU MODE (channel): all lectures incl. distributed training", c: "GPU MODE", u: CH("GPUMODE"), q: "GPU MODE lectures", k: "channel" },
  fcc_cuda: { t: "CUDA Programming Course – High-Performance Computing with GPUs (Elliot Arledge)", c: "freeCodeCamp.org", u: YT("86FAWCzIe_4"), q: "freeCodeCamp CUDA Programming Course High-Performance Computing with GPUs", k: "video", len: "12h" },
  rush_tts: { t: "Speculations on Test-Time Scaling (o1)", c: "Sasha Rush", u: YT("6PEJ96k1kiw"), q: "Sasha Rush Speculations on Test-Time Scaling", k: "video", len: "1h" },
  yannic: { t: "Yannic Kilcher: DeepSeekMath / DeepSeek-R1 paper walkthroughs (gap-filler)", c: "Yannic Kilcher", u: CH("YannicKilcher"), q: "Yannic Kilcher DeepSeekMath GRPO paper explained", k: "channel" },
  nanda_framework: { t: "Walkthrough: A Mathematical Framework for Transformer Circuits", c: "Neel Nanda", u: YT("KV5gbOmHbjU"), q: "Neel Nanda walkthrough A Mathematical Framework for Transformer Circuits", k: "video" },
  nanda_channel: { t: "Neel Nanda (channel): paper walkthroughs + live interp research", c: "Neel Nanda", u: CH("neelnanda2469"), q: "Neel Nanda mechanistic interpretability", k: "channel" },
  outlier_ddpm: { t: "Diffusion Models | Paper Explanation | Math Explained", c: "Outlier", u: YT("HoKDTa5jHvg"), q: "Outlier Diffusion Models Paper Explanation Math Explained", k: "video", len: "33m" },

  /* ---------- Interview prep ---------- */
  neetcode_150: { t: "NeetCode: Blind 75 solutions (playlist; every problem page also links its own NeetCode video)", c: "NeetCode", u: PL("PLot-Xpze53ldVwtstag2TL4HQhAnC8ATf"), q: "NeetCode 150", k: "playlist" },
  neetcode_channel: { t: "NeetCode (channel)", c: "NeetCode", u: CH("NeetCode"), q: "NeetCode", k: "channel" },
  striver_channel: { t: "take U forward (Striver): recursion, DP, trees, graphs", c: "take U forward", u: CH("takeUforward"), q: "take U forward Striver", k: "channel" },
  striver_dp: { t: "Striver DP Series (playlist)", c: "take U forward", u: PL("PLgUwDviBIf0qUlt5H_kiKYaNSqJ81PMMY"), q: "Striver dynamic programming playlist take U forward", k: "playlist" },
  striver_graph: { t: "Striver Graph Series (playlist)", c: "take U forward", u: PL("PLgUwDviBIf0oE3gA41TKO2H5bHpPd7fzn"), q: "Striver graph series take U forward", k: "playlist" },
  arjancodes: { t: "ArjanCodes (channel): clean Python design, OOP, dataclasses, pytest", c: "ArjanCodes", u: CH("ArjanCodes"), q: "ArjanCodes", k: "channel" },
  exponent_mlsd: { t: "ML System Design mock interviews", c: "Exponent", u: CH("tryexponent"), q: "Exponent machine learning system design mock interview", k: "channel" },
  hello_interview: { t: "Hello Interview (channel): system-design frameworks", c: "Hello Interview", u: CH("hello_interview"), q: "Hello Interview system design", k: "channel" },

  /* ---------- Podcasts ---------- */
  dwarkesh_sholto: { t: "Sholto Douglas & Trenton Bricken: how frontier researchers think (RL, interp, scaling)", c: "Dwarkesh Podcast", u: YT("64lXQP6cs5M"), q: "Dwarkesh Sholto Douglas Trenton Bricken", k: "video" },
  dwarkesh_schulman: { t: "John Schulman: post-training and research taste", c: "Dwarkesh Podcast", u: YT("Wo95ob_s_NI"), q: "Dwarkesh John Schulman", k: "video" },
  dwarkesh_channel: { t: "Dwarkesh Podcast (channel): episodes with researchers from each lab", c: "Dwarkesh Patel", u: CH("DwarkeshPatel"), q: "Dwarkesh Podcast", k: "channel" },
  lex_dario: { t: "Dario Amodei, Amanda Askell & Chris Olah (Lex Fridman #452)", c: "Lex Fridman", u: YT("ugvHCXCOmm4"), q: "Lex Fridman Dario Amodei Amanda Askell Chris Olah", k: "video", len: "5h" },

  /* ---------- Non-AI (Section 11) ---------- */
  dalio: { t: "How the Economic Machine Works", c: "Ray Dalio", u: YT("PHe0bXAIuk0"), q: "Ray Dalio How the Economic Machine Works", k: "video", len: "31m" },
  housel: { t: "Morgan Housel: The Psychology of Money (interviews)", c: "The Knowledge Project / Tim Ferriss", q: "Morgan Housel Psychology of Money interview Knowledge Project", k: "talk" },
  kaufman: { t: "Josh Kaufman: The Key Principles of Running Any Business", c: "Modern Wisdom", q: "Modern Wisdom Josh Kaufman key principles of running any business", k: "talk" },
  damodaran: { t: "Aswath Damodaran: NYU Corporate Finance lectures (free)", c: "Aswath Damodaran", u: CH("AswathDamodaranonValuation"), q: "Aswath Damodaran corporate finance NYU lecture 1", k: "channel" },
  acquired_tsmc: { t: "Acquired: TSMC episode", c: "Acquired", q: "Acquired podcast TSMC", k: "talk" },
  acquired_nvidia: { t: "Acquired: NVIDIA episodes", c: "Acquired", q: "Acquired podcast NVIDIA", k: "talk" },
  acquired_costco: { t: "Acquired: Costco", c: "Acquired", q: "Acquired podcast Costco", k: "talk" },
  acquired_microsoft: { t: "Acquired: Microsoft", c: "Acquired", q: "Acquired podcast Microsoft", k: "talk" },
  acquired_channel: { t: "Acquired (channel)", c: "Acquired", u: CH("AcquiredFM"), q: "Acquired podcast", k: "channel" },
  asianometry: { t: "Asianometry: semiconductor history", c: "Asianometry", u: CH("Asianometry"), q: "Asianometry TSMC history", k: "channel" },
  chipwar: { t: "Chris Miller: Chip War talks and interviews", c: "Chris Miller", q: "Chris Miller Chip War talk", k: "talk" },
  shiller: { t: "Robert Shiller: ECON 252 Financial Markets (2011)", c: "Open Yale Courses", u: PL("PL8FB14A2200B87185"), q: "Shiller ECON 252 Financial Markets Open Yale", k: "playlist" },
  buffett_uf: { t: "Warren Buffett: 1998 University of Florida MBA talk", c: "Warren Buffett", u: YT("2MHIcabnjrA"), q: "Warren Buffett 1998 University of Florida MBA", k: "talk" },
  hamming_you: { t: "Richard Hamming: You and Your Research (1995)", c: "Richard Hamming", u: YT("a1zDuOPkMSw"), q: "Richard Hamming You and Your Research 1995", k: "talk" },
  hamming_learning: { t: "Richard Hamming: Learning to Learn (Naval Postgraduate School series)", c: "Richard Hamming", u: PL("PL2FF649D0C4407B30"), q: "Richard Hamming Learning to Learn lecture series", k: "playlist" },
  thinking_game: { t: "The Thinking Game (full documentary)", c: "Google DeepMind", u: YT("d95J8yzvjbQ"), q: "The Thinking Game full documentary Google DeepMind", k: "video", len: "1h24m" },
  alphago: { t: "AlphaGo – The Movie (full documentary)", c: "Google DeepMind", u: YT("WXuK6gekU1Y"), q: "AlphaGo The Movie full award-winning documentary", k: "video", len: "1h30m" },
  voss: { t: "Chris Voss: Never Split the Difference (Talks at Google)", c: "Talks at Google", u: YT("guZa7mQV1l0"), q: "Chris Voss Never Split the Difference Talks at Google", k: "talk", len: "50m" },
  voss_huberman: { t: "Chris Voss on Huberman Lab", c: "Huberman Lab", q: "Huberman Lab Chris Voss negotiation", k: "talk" },
  rumelt: { t: "Richard Rumelt: Good Strategy/Bad Strategy (LSE, 2011)", c: "LSE", q: "Richard Rumelt Good Strategy Bad Strategy LSE lecture", k: "talk", len: "1h30m" },
  allison: { t: "Graham Allison: Is war between China and the US inevitable? (TED)", c: "TED", q: "Graham Allison Is war between China and the US inevitable TED", k: "talk" },
  perun: { t: "Perun: defense economics (pick 2–3 episodes)", c: "Perun", u: CH("PerunAU"), q: "Perun defense economics", k: "channel" },
};
