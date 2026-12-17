/* Channels, playlists and talks: for browsing (Library page), plan text and the Non-AI page.
 * The course itself (every video, week by week) is in course.js + library.js, keyed by YouTube ID.
 *
 * Fields:
 *   t  title            c  channel / speaker
 *   u  direct YouTube URL (video, playlist or channel). Optional.
 *   q  YouTube search query used for the always-available "Search" fallback link.
 *   k  kind: "video" | "playlist" | "channel" | "talk"
 *   len  approximate length (optional)
 *
 * Reference an entry anywhere in markdown content as [[v:key]] (a YouTube ID from library.js works too).
 * The "Check YouTube links" GitHub Action (scripts/check_links.mjs) verifies every direct link weekly.
 */
window.PLAN = window.PLAN || {};

const YT = (id) => "https://www.youtube.com/watch?v=" + id;
const PL = (id) => "https://www.youtube.com/playlist?list=" + id;
const CH = (h) => "https://www.youtube.com/@" + h;

PLAN.videos = {
  /* ---------- Setup / big picture ---------- */
  karpathy_channel: { t: "Andrej Karpathy (channel)", c: "Andrej Karpathy", u: CH("AndrejKarpathy"), q: "Andrej Karpathy", k: "channel" },

  /* ---------- 3Blue1Brown ---------- */
  b3_linalg: { t: "Essence of Linear Algebra (playlist)", c: "3Blue1Brown", u: PL("PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab"), q: "3Blue1Brown Essence of linear algebra", k: "playlist" },
  b3_calc: { t: "Essence of Calculus (playlist)", c: "3Blue1Brown", u: PL("PLZHQObOWTQDMsr9K-rj53DwVRMYO3t5Yr"), q: "3Blue1Brown Essence of calculus", k: "playlist" },
  b3_nn: { t: "Neural networks (playlist)", c: "3Blue1Brown", u: PL("PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi"), q: "3Blue1Brown neural networks playlist", k: "playlist" },

  /* ---------- Karpathy: Zero to Hero ---------- */
  z2h: { t: "Neural Networks: Zero to Hero (playlist)", c: "Andrej Karpathy", u: PL("PLAqhIrjkxbuWI23v9cThsA9GvCAUhRvKZ"), q: "Karpathy Neural Networks Zero to Hero", k: "playlist" },

  /* ---------- Vizuara (your core teacher) and intuition channels ---------- */
  sq_channel: { t: "StatQuest (channel): bias/variance, regularization, ROC/AUC, PCA refreshers", c: "StatQuest with Josh Starmer", u: CH("statquest"), q: "StatQuest", k: "channel" },
  vizuara_llm: { t: "Building LLMs from Scratch (playlist)", c: "Vizuara", u: PL("PLPTV0NXA_ZSgsLAr8YCgCwhPIJNNtexWu"), q: "Vizuara Building LLMs from scratch playlist", k: "playlist" },
  vizuara_channel: { t: "Vizuara (channel)", c: "Vizuara", u: CH("vizuara"), q: "Vizuara AI", k: "channel" },
  vizuara_nnfs: { t: "Building Neural Networks from Scratch (restart from lecture 1 in week 1)", c: "Vizuara", u: PL("PLPTV0NXA_ZSj6tNyn_UadmUeU3Q3oR-hu"), q: "Vizuara Building Neural Networks from Scratch", k: "playlist" },
  vizuara_fml: { t: "Foundations for Machine Learning: linear algebra, calculus, probability, optimization", c: "Vizuara", u: PL("PLPTV0NXA_ZSiLI0ZfZYbHM2FPHKIuMW6K"), q: "Vizuara Foundations for Machine Learning", k: "playlist" },
  vizuara_tbd: { t: "Machine Learning: Teach by Doing", c: "Vizuara", u: PL("PLPTV0NXA_ZSi-nLQ4XV2Mds8Z7bihK68L"), q: "Vizuara Machine Learning Teach by Doing", k: "playlist" },
  vizuara_cv: { t: "Computer Vision from Scratch", c: "Vizuara", u: PL("PLPTV0NXA_ZSgmWYoSpY_2EJzPJjkke4Az"), q: "Vizuara Computer vision from scratch", k: "playlist" },
  vizuara_deepseek: { t: "Build DeepSeek from Scratch: MLA, MoE, multi-token prediction", c: "Vizuara", u: PL("PLPTV0NXA_ZSiOpKKlHCyOq9lnp-dLvlms"), q: "Vizuara Build DeepSeek from Scratch", k: "playlist" },
  vizuara_reasoning: { t: "Reasoning LLMs from Scratch: RL, PPO, GRPO", c: "Vizuara", u: PL("PLPTV0NXA_ZSijcbUrRZHm6BrdinLuelPs"), q: "Vizuara Reasoning LLMs from Scratch", k: "playlist" },
  vizuara_vlm: { t: "Transformers for Vision and Multimodal LLMs", c: "Vizuara", u: PL("PLPTV0NXA_ZSgMaz0Mu-SjCPZNUjz6-6tN"), q: "Vizuara Transformers for Vision and Multimodal LLMs", k: "playlist" },
  vizuara_inference: { t: "LLM Inference", c: "Vizuara", u: PL("PLPTV0NXA_ZShQvMQwbrvXy1UtI1DiGlu7"), q: "Vizuara LLM Inference", k: "playlist" },
  vizuara_diffusion: { t: "The Principles of Diffusion Models", c: "Vizuara", u: PL("PLPTV0NXA_ZShSUHKLhdHAdAw5oM9vM1Yf"), q: "Vizuara The Principles of Diffusion Models", k: "playlist" },
  vizuara_papers: { t: "Reading AI/ML research papers", c: "Vizuara", u: PL("PLPTV0NXA_ZSjwuplBzByj1Ly-e5ld_dK9"), q: "Vizuara Reading AI ML research papers", k: "playlist" },
  vizuara_mental: { t: "The Great Mental Models of Artificial Intelligence", c: "Vizuara", u: PL("PLPTV0NXA_ZShaAt0i_YbTh_VyxZIyOjKU"), q: "Vizuara The great mental models of artificial intelligence", k: "playlist" },
  vizuara_dsa: { t: "Data Structures and Algorithms in Python", c: "Vizuara", u: PL("PLPTV0NXA_ZSgHj4a9CE1KLSarhkjocecO"), q: "Vizuara Data Structures and Algorithms in Python", k: "playlist" },

  /* ---------- University depth ---------- */
  mit_18s096: { t: "Matrix Calculus for Machine Learning and Beyond (18.S096, IAP 2023)", c: "MIT OpenCourseWare (Edelman & Johnson)", u: PL("PLUl4u3cNGP62EaLLH92E_VCN4izBKK6OE"), q: "MIT 18.S096 Matrix Calculus for Machine Learning and Beyond", k: "playlist" },
  mit_1806: { t: "MIT 18.06 Linear Algebra (Gilbert Strang): gap-filler", c: "MIT OpenCourseWare", u: PL("PL49CF3715CB9EF31D"), q: "MIT 18.06 Linear Algebra Gilbert Strang", k: "playlist" },
  ng_c2: { t: "Improving Deep Neural Networks (Course 2)", c: "DeepLearning.AI (Andrew Ng)", u: PL("PLkDaE6sCZn6Hn0vK8co82zjQtt3T2Nkqc"), q: "Andrew Ng Improving Deep Neural Networks hyperparameter tuning regularization optimization", k: "playlist" },
  cs231n: { t: "CS231n (2017): Training Neural Networks I & II", c: "Stanford University School of Engineering", u: PL("PL3FW7Lu3i5JvHM8ljYj-zLfQRF3EO8sYv"), q: "CS231n 2017 Lecture 6 Training Neural Networks", k: "playlist" },
  brunton_svd: { t: "Singular Value Decomposition (SVD) series + PCA", c: "Steve Brunton", u: PL("PLMrJAkhIeNNSVjnsviglFoY2nXildDCcv"), q: "Steve Brunton singular value decomposition SVD overview", k: "playlist" },
  cs336: { t: "Stanford CS336: Language Modeling from Scratch (lectures playlist)", c: "Stanford Online", u: PL("PLoROMvodv4rOY23Y0BoGoBGgQ1zmU_MT_"), q: "Stanford CS336 Language Modeling from Scratch lecture", k: "playlist" },
  silver: { t: "UCL Course on RL (David Silver): gap-filler", c: "Google DeepMind", u: PL("PLqYmG7hTraZDM-OYHWgPebj2MfCFzFObQ"), q: "David Silver RL course lecture 1", k: "playlist" },
  cs285: { t: "Berkeley CS285 Deep RL (Sergey Levine): policy gradients & actor-critic", c: "RAIL / Sergey Levine", u: PL("PL_iWQOsE6TfVYGEGiAOMaOzzv41Jfm_Ps"), q: "CS285 policy gradients Sergey Levine", k: "playlist" },
  abbeel: { t: "Foundations of Deep RL (6-lecture series)", c: "Pieter Abbeel", u: PL("PLwRJQ4m4UJjNymuBM9RdmB3Z9N5-0IlY0"), q: "Pieter Abbeel Foundations of Deep RL lecture 3 policy gradients", k: "playlist" },
  mutual_rl: { t: "RL By The Book (series)", c: "Mutual Information", u: PL("PLzvYlJMoZ02Dxtwe-MmH4nOB5jYlMGBjr"), q: "Mutual Information Reinforcement Learning by the book", k: "playlist" },

  /* ---------- Umar Jamil ---------- */
  umar_channel: { t: "Umar Jamil (channel)", c: "Umar Jamil", u: CH("umarjamilai"), q: "Umar Jamil", k: "channel" },

  /* ---------- Other build-along ---------- */
  raschka_workshop: { t: "Building LLMs from the Ground Up: A 3-hour Coding Workshop", c: "Sebastian Raschka", u: YT("quh7z1q7-uc"), q: "Sebastian Raschka Building LLMs from the Ground Up 3-hour coding workshop", k: "video", len: "2h45m" },
  gpumode_channel: { t: "GPU MODE (channel): all lectures incl. distributed training", c: "GPU MODE", u: CH("GPUMODE"), q: "GPU MODE lectures", k: "channel" },
  yannic: { t: "Yannic Kilcher: DeepSeekMath / DeepSeek-R1 paper walkthroughs (gap-filler)", c: "Yannic Kilcher", u: CH("YannicKilcher"), q: "Yannic Kilcher DeepSeekMath GRPO paper explained", k: "channel" },
  nanda_channel: { t: "Neel Nanda (channel): paper walkthroughs + live interp research", c: "Neel Nanda", u: CH("neelnanda2469"), q: "Neel Nanda mechanistic interpretability", k: "channel" },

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
  dwarkesh_channel: { t: "Dwarkesh Podcast (channel): episodes with researchers from each lab", c: "Dwarkesh Patel", u: CH("DwarkeshPatel"), q: "Dwarkesh Podcast", k: "channel" },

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
