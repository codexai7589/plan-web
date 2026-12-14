/* Your Notion study notes, mapped to the interview topic map and the flashcards.
 * nid: the Notion page id (the link opens it in Notion; only people with access to your workspace can read it).
 * topics: topic ids from topics.js. The topic map lists the note under each one.
 * cards: built-in cards (by question) that test what the note covers. Cards made from a note carry n: "<id>" in cards.js.
 * g: the group the note is listed under on the My notes page.
 * Only titles and links are stored here, never note text: this repository is public, so keep personal or work pages out. */
window.PLAN = window.PLAN || {};

PLAN.notes = [
  { id: "self-vs-flash", g: "Transformers & attention", t: "Self Attention Vs Flash Attention", nid: "2e33c92fe67c80ccaab7c2cb9e969024", topics: ["flash", "attention", "kv", "posenc"], cards: ["Why FlashAttention is faster despite more FLOPs", "Attention complexity"] },
  { id: "alibi-rope", g: "Transformers & attention", t: "ALiBi vs RoPE — Deep Dive", nid: "3783c92fe67c80f1af6ac3ff86033da7", topics: ["posenc", "longctx"], cards: ["ALiBi", "RoPE key property", "Extending RoPE: interpolation, NTK, YaRN"] },
  { id: "gqa-mqa-mha", g: "Transformers & attention", t: "GQA vs MQA vs MHA — The Complete Deep Dive", nid: "3783c92fe67c805d8934d12ece57ff53", topics: ["kv", "attention"], cards: ["GQA saves what?", "KV cache size formula"] },
  { id: "llm-stacks", g: "Transformers & attention", t: "Modern LLM Stacks: ChatGPT, Claude, Mistral, DeepSeek (Engineer View)", nid: "3783c92fe67c80b29d3cc3d9f92c32ad", topics: ["arch", "moe", "kv"] },

  { id: "tp-fsdp", g: "Training at scale", t: "Tensor Parallelism and FSDP", nid: "37b3c92fe67c80fb8231f0c120dd2f3c", topics: ["dist", "pretrain-run"], cards: ["ZeRO stages"] },
  { id: "train-infra", g: "Training at scale", t: "Training Infrastructure & Parallelism (Deep Dive)", nid: "3783c92fe67c8005adeac42ce9bb44ea", topics: ["dist", "pretrain-run", "mixedprec", "lora"], cards: ["ZeRO stages"] },
  { id: "mixed-prec", g: "Training at scale", t: "MIXED PRECISIONS", nid: "3713c92fe67c80cf944aded3d337a94b", topics: ["mixedprec", "quant"], cards: ["fp16 vs bf16", "FP8: E4M3 vs E5M2", "Adam memory per parameter (fp32)"] },
  { id: "cosine-lr", g: "Training at scale", t: "Why Transformer using Cosine Annealing as LR Scheduling Technique?", nid: "37a3c92fe67c8071bb16dd2174709424", topics: ["optim"], cards: ["Why warmup for Adam?"] },
  { id: "ssl-kd", g: "Training at scale", t: "Semi-Supervised Learning (SSL) and Knowledge Distillation (KD)", nid: "37a3c92fe67c8008a371ce16506ec721", topics: ["distill", "regularize"], cards: ["Knowledge-distillation loss"] },

  { id: "ppo-rlhf", g: "Post-training & RL", t: "PPO for RLHF – From Intuition to Production", nid: "3783c92fe67c80efa823c5d26585b88f", topics: ["rlhf"], cards: ["PPO clipped objective", "PPO-RLHF needs which 4 models?"] },
  { id: "dpo", g: "Post-training & RL", t: "Direct Preference Optimization (DPO) – Simple Guide for LLM Engineers", nid: "3783c92fe67c80b38082c8eb52c642eb", topics: ["rlhf"], cards: ["DPO loss"] },
  { id: "grpo", g: "Post-training & RL", t: "GRPO – Group-Based Preference Optimization for LLMs", nid: "3783c92fe67c80ed9d35e5b942d8d9e4", topics: ["grpo", "rlhf", "reasoning-ttc"], cards: ["GRPO advantage"] },

  { id: "decoding-notes", g: "Inference & serving", t: "Beam, Greedy, Speculative Decoding", nid: "31b3c92fe67c802f9511c8b39d4ed67d", topics: ["decoding", "specdec"], cards: ["Speculative decoding acceptance", "Why speculative sampling is lossless", "Top-p (nucleus) sampling", "Beam search length penalty"] },
  { id: "vllm-trt", g: "Inference & serving", t: "vLLM vs TensorRT-LLM vs Tensor Parallelism (Deep Dive)", nid: "3783c92fe67c80e28068de4b9518564b", topics: ["vllm", "serving-eng", "dist"], cards: ["Continuous batching", "PagedAttention"] },

  { id: "chunking", g: "RAG & retrieval", t: "Chunking", nid: "2de3c92fe67c802292eaeeb12953dda8", topics: ["rag"], cards: ["Chunking: size, overlap, stride"] },
  { id: "rerankers", g: "RAG & retrieval", t: "Why Rerankers beat Bigger Embeddings.", nid: "2de3c92fe67c80fd9402e5b93c20646d", topics: ["rag"], cards: ["Bi-encoder vs cross-encoder"] },
  { id: "mmr-mrr-rrf", g: "RAG & retrieval", t: "MMR, MRR, RRF and Alternatives", nid: "37b3c92fe67c8019824cf5f1f6a9f83b", topics: ["rag", "rag-eval"], cards: ["Maximal marginal relevance (MMR)", "Reciprocal rank fusion", "recall@k vs MRR vs nDCG@k"] },
  { id: "rag-types", g: "RAG & retrieval", t: "Types of RAG", nid: "2de3c92fe67c807a9406c21f48bc0020", topics: ["rag", "adv-rag"] },
  { id: "graphrag", g: "RAG & retrieval", t: "Complete GraphRAG Mental Model.", nid: "37a3c92fe67c803c802ae6d4a4fc8887", topics: ["adv-rag"], cards: ["GraphRAG vs vector RAG"] },
  { id: "vec-norm", g: "RAG & retrieval", t: "Explanation of Vectors and Normalization in Embeddings Before Dot Product", nid: "3783c92fe67c8080854ccad3a6f82945", topics: ["vectordb", "rag"] },
  { id: "vec-index", g: "RAG & retrieval", t: "System Design for > million embeddings in RAG", nid: "31a3c92fe67c80e7861aefe93c9e77a8", topics: ["vectordb", "ml-design"], cards: ["IVF and product quantization", "HNSW in one breath", "Memory for 1B vectors of 768 dims"] },
  { id: "rag-1b", g: "RAG & retrieval", t: "Production RAG Pipeline for 1B Documents with p99 < 100ms", nid: "37a3c92fe67c8015b71ac7425732fa6d", topics: ["rag", "vectordb", "ml-design", "serving-eng"] },
  { id: "doc-parsing", g: "RAG & retrieval", t: "Production-Grade Document Parsing and LLM Pipelines", nid: "3803c92fe67c80ef8e0fcf561460c34f", topics: ["rag"] },

  { id: "router-agents", g: "Agents & evals", t: "System Design: Router + Specialist-Agent System for Enterprise Support Copilot", nid: "37a3c92fe67c8024a01acc20c04134e1", topics: ["multi-agent", "agents", "guardrails", "ml-design"] },
  { id: "rag-agent-eval", g: "Agents & evals", t: "RAG & Agentic AI Pipeline Evaluation — Complete Guide", nid: "37b3c92fe67c80dcabf1fe2976be89ff", topics: ["rag-eval", "agent-eval", "evals"], cards: ["Four common RAG eval metrics"] },

  { id: "genai-api", g: "Production & deployment", t: "Production Gen AI API & Deployment — Interview / Design Playbook", nid: "3813c92fe67c806abb1afaab03ded991", topics: ["serving-eng", "mlops"] },
  { id: "infra-guide", g: "Production & deployment", t: "AI/ML/GenAI Infra, System Design, Deployments & Databricks — Interview Prep", nid: "3713c92fe67c80098b6bf3faa7ae68cd", topics: ["ml-design", "mlops", "drift", "dist", "vectordb"] },
  { id: "hipaa", g: "Production & deployment", t: "What is HIPAA Compliance?", nid: "37b3c92fe67c809bb112f652fc398dfe", topics: ["guardrails"] },

  { id: "iou", g: "Vision & multimodal", t: "Intersection Over Union PyTorch Implementation.", nid: "657539de0c3f48959020a4ea1015987b", topics: ["detection"] },
  { id: "nms", g: "Vision & multimodal", t: "Non Max Suppression and PyTorch Implementation.", nid: "c3efb6be5a704afebbdccc692c36a6ce", topics: ["detection"], cards: ["Non-maximum suppression"] },
  { id: "map", g: "Vision & multimodal", t: "Mean Average Precision(mAP)", nid: "ded498725c2b4bd8b453acaae0fd2a08", topics: ["detection"], cards: ["mAP@0.5"] },
  { id: "od-intro", g: "Vision & multimodal", t: "Object Detection(INTRO)", nid: "75625b3f6a314f75aa5fa67bedc5612e", topics: ["detection"] },
  { id: "od-aladdin", g: "Vision & multimodal", t: "Object Detection(ALLADIN PERRSON)", nid: "490ba3f33d10440aab9aff5615a93b18", topics: ["detection"] },
  { id: "yolov8", g: "Vision & multimodal", t: "YOLOv8 : SOTA Model.", nid: "fbe1f0306d8c4b91959a77d32947c1a9", topics: ["detection"] },
  { id: "yolo-nas", g: "Vision & multimodal", t: "Yolo-Nas Overview", nid: "6c3f6befd8d04123be2d8dffb00bdd4a", topics: ["detection"] },
  { id: "bytetrack", g: "Vision & multimodal", t: "Byte Tracking", nid: "1383c92fe67c80e880b7cce98059a246", topics: ["detection"] },
  { id: "img-prep", g: "Vision & multimodal", t: "Image Preprocessing in pytorch", nid: "1b03c92fe67c8025be88e7dfc31cbeef", topics: ["cnn", "detection"] },
  { id: "img-prep2", g: "Vision & multimodal", t: "Image Preprocessing.", nid: "f8b5c0c0ecff45a89560c294ef3e1f8e", topics: ["cnn"] },
  { id: "cv-prod", g: "Vision & multimodal", t: "Production Level CV questions", nid: "1b03c92fe67c8004baaed359a908f8d5", topics: ["detection"] },
  { id: "cv-links", g: "Vision & multimodal", t: "Computer vision Interview Question links", nid: "73bb099bd6484058a35f607534466fe3", topics: ["detection", "cnn"] },
  { id: "mm-guide", g: "Vision & multimodal", t: "ULTIMATE_MULTIMODAL_LLM_INTERVIEW_GUIDE", nid: "31b3c92fe67c80fcb374e29959bcb28b", topics: ["vit-clip", "vlm", "diffusion"] },

  { id: "dl-iq", g: "Interview Q&A and guides", t: "DEEP LEARNING INTERVIEW QUESTIONS", nid: "e4ef772cbad04089a005d9f5ebbdc919", topics: ["backprop", "optim", "init-norm", "regularize", "cnn", "rnn", "unsup"], cards: ["Xavier vs Kaiming init", "BatchNorm train vs eval", "Why 1×1 convs, depthwise-separable convs and residuals mattered"] },
  { id: "ml-iq", g: "Interview Q&A and guides", t: "Machine learning Interview Questions", nid: "428b92ef615e4fc6b35acaf6118c1f7c", topics: ["trees", "regularize", "ml-theory"], cards: ["Gini vs entropy", "Bias–variance trade-off"] },
  { id: "adv-iq", g: "Interview Q&A and guides", t: "Advance Topic Interview Questions", nid: "1753c92fe67c804c873cca3c454de984", topics: ["rnn", "arch", "metrics", "stats", "ml-theory", "optim", "regularize", "unsup", "cnn", "rag"] },
  { id: "genai-guide", g: "Interview Q&A and guides", t: "GenAI_Complete_Guide", nid: "2de3c92fe67c81a180fbfe653de5e3b5", topics: ["attention", "posenc", "tokenization", "scaling", "decoding", "evals", "quant", "lora", "distill", "kv", "moe", "rag", "agents", "guardrails", "specdec", "flash"] },
  { id: "genai-rev", g: "Interview Q&A and guides", t: "GEN AI INTERVIEW REVISION", nid: "31b3c92fe67c80e4b2c0cf82bf0a5246", topics: ["evals", "serving-eng", "rag"] },
  { id: "senior-guide", g: "Interview Q&A and guides", t: "Senior AIML ENGINEER GUIDE", nid: "3773c92fe67c806992a1d2c4e46a49f4", topics: ["vectordb", "rag", "adv-rag", "vllm", "lora", "rlhf", "agents", "evals", "mlops", "guardrails"] },

  { id: "ai-coding", g: "Coding & study plans", t: "AI CODING QUESTIONS", nid: "3503c92fe67c80d983d2ddcfd83012d9", topics: ["practical-coding", "rag", "vectordb"] },
  { id: "dsa-eng", g: "Coding & study plans", t: "DSA and Engineering Coding", nid: "2e33c92fe67c80af8f09c06416354e97", topics: ["practical-coding", "concurrency"] },
  { id: "dsa-plan", g: "Coding & study plans", t: "DSA MASTERY PLAN", nid: "1f13c92fe67c80c9b262e49cd629267a", topics: ["practical-coding"] },
  { id: "sysdesign-plan", g: "Coding & study plans", t: "SYSTEM DESIGN MASTERY", nid: "3533c92fe67c80fa9dbbf21f537d05f0", topics: ["ml-design"] },
  { id: "aiml-plan", g: "Coding & study plans", t: "AI_ML", nid: "3543c92fe67c80daa920e7d799ce0217", topics: ["backprop", "cnn", "rnn", "attention", "diffusion", "rlhf"] },
  { id: "papers", g: "Coding & study plans", t: "Research Papers to Replicate", nid: "1f23c92fe67c80a3b997e93b45a181ac", topics: ["cnn", "regularize"] },
];
