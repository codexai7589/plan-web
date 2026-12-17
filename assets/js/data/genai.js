/* The GenAI engineer course (#/genai): 12 weeks in 4 units, separate from the research plan and not dated.
 * Each week: learn, watch, read, build, check yourself (3 questions with answers), flashcards (3), and the system
 * designs it connects to. Designs: #/genai/designs.
 *
 * Sources: every video is on YouTube; its title and channel are copied from YouTube's oEmbed endpoint (no lengths:
 * YouTube's watch page is not fetched). Papers and documentation are the official pages named in each reading.
 * The explanations, build tasks, self-checks, cards and design answers are written for this course. Numbers in the
 * designs marked "assumed" are estimates to practise the arithmetic with, not facts about any company.
 *
 * Adding a week or a video: the video goes into library.js first (title, channel); validate.mjs checks every link.
 * Flashcards are the "cards" lists here; they join the deck "GenAI course", not the research weeks.
 */
window.PLAN = window.PLAN || {};

PLAN.genai = {
  title: "GenAI engineer course: RAG, agents, evaluation and system design",
  sub: "Twelve weeks in four units, built like the research plan: learn, watch, build, check yourself, flashcards, and the system designs. It is separate from the research plan and has no dates or deadlines.",
  deck: "GenAI course",
  units: [
    { n: 1, t: "LLM foundations for applications", why: "How the model behaves, what a call costs, and how to tell whether it works before you build around it." },
    { n: 2, t: "Retrieval-augmented generation (RAG)", why: "Give the model the right documents at the right time, then measure whether it used them." },
    { n: 3, t: "Agents and tools", why: "Let the model call tools in a loop, safely, with a person where it matters." },
    { n: 4, t: "Serving and system design", why: "Latency, memory and cost, and the design questions interviewers ask: a document assistant, a support agent, a code-review bot, a gateway and a research agent." },
  ],
  weeks: [
    {
      n: 1, u: 1, t: "How an LLM call really works",
      goal: "Explain tokens, context windows, sampling and cost well enough to predict what a request costs and why an answer changed.",
      learn: `- **Tokens, not words.** A model reads and writes tokens: pieces of text, often part of a word. English averages roughly four characters per token, so a page of 1,000 words is around 1,300 tokens. Every count in this course is in tokens.
- **Next-token prediction.** The model is trained to predict the next token and writes its answer one token at a time, each conditioned on everything before it. It does not look things up unless the text is in the prompt.
- **The context window** is the most the model can see in one request: your prompt, the conversation so far, tool results and the answer, together. Anything outside it does not exist for the model.
- **Sampling.** Temperature changes how spread out the choice of the next token is. Lower values make answers more repeatable. Zero does not guarantee identical output on every provider, so never rely on it for correctness.
- **Cost** is input tokens times the input price, plus output tokens times the output price. Output is usually priced higher. Long prompts that you resend on every turn are the usual surprise.
- **Hallucination** means a fluent answer the model is not grounded in. It is not a bug you patch once: you design around it with retrieval, schemas, tests and checks.`,
      v: [
        ["7xTGNNLPyMI", "A long introduction to how these models are trained and what they are doing, from the ground up."],
        ["wjZofJX0v4M", "The transformer architecture, visualised: how next-token prediction is built from attention."],
        ["zduSFxRajkE", "How the tokeniser turns text into the integers the model actually sees."],
      ],
      read: [
        ["Anthropic: prompt caching", "https://platform.claude.com/docs/en/build-with-claude/prompt-caching", "How repeated prompt prefixes are billed and why the order of the prompt matters."],
      ],
      build: {
        t: "Count the cost before you build",
        spec: "Use any provider, or a free local model through Ollama. Write a script that sends five prompts of different lengths, reads the token counts the API returns, and prints the cost of each call from the provider's current price list. Put the numbers in a table.",
        done: ["Five calls logged with input and output token counts", "Cost per call computed from the provider's price list, with the page cited", "One paragraph: which part of a request costs the most, and why"],
      },
      q: [
        ["Why can two identical prompts give different answers?", "Sampling. The next token is drawn from a probability distribution, and temperature controls how spread out it is. Providers also change models and infrastructure, and at zero temperature the output is still not guaranteed identical. Design so that correctness does not depend on identical wording."],
        ["A request uses 6,000 input tokens and 800 output tokens. What decides its cost?", "The two token counts, each multiplied by its own price, then added. Output is usually priced several times higher than input, so a long generated answer can cost more than a long prompt. Multiply the per-request cost by how many times the request runs, including retries."],
        ["Why does a model seem to forget something said earlier in a long conversation?", "Only what is inside the context window is visible. Older turns are dropped, summarised or truncated when the window fills. Long contexts are also used unevenly: information in the middle is easier to miss (Week 5 covers this)."],
      ],
      cards: [
        ["What is a token?", "A piece of text the model reads and writes, often part of a word. English averages roughly four characters per token."],
        ["What is the context window?", "The most tokens the model can attend to in one request: the prompt, the history, tool results and the answer together."],
        ["What does temperature control?", "How spread out the choice of the next token is. Lower is more repeatable; zero does not guarantee identical output."],
      ],
    },
    {
      n: 2, u: 1, t: "Structured output, tool calls and evals",
      goal: "Get the model to return data your code can trust, and measure whether a prompt change made things better or worse.",
      learn: `- **Ask for a schema, not a paragraph.** Structured Outputs constrain the response to a JSON Schema you supply. OpenAI's guide makes the point that matters generally: JSON mode guarantees valid JSON, not your fields, so prefer schema-constrained output when the provider offers it. Your code still has to handle refusals, incomplete responses and errors.
- **A tool call** is the model asking your code to run a function with arguments that match a schema. The model chooses; your code executes; the result goes back into the context. Nothing runs by itself.
- **Prompts are code.** Keep them in version control, give each one an identifier, and change one thing at a time.
- **Evals** are tests for behaviour: fixed inputs with expected outputs or grading rules, run on every change. Start with 30 to 50 real cases and add every failure you see in use.
- **An LLM as judge** is useful for open-ended answers, but judges have biases. Check the judge against a few cases that a person graded before you trust its scores.`,
      v: [
        ["1Ny2ZVfkGrI", "An introduction to evaluating RAG systems and agents: what to measure, and why surface metrics are not enough."],
        ["JGGE9n-mTlc", "Tool calling step by step in an agents tutorial: the schema, the call and the result that goes back to the model."],
      ],
      read: [
        ["OpenAI: Structured outputs", "https://developers.openai.com/api/docs/guides/structured-outputs", "The guide on schema-constrained output, how it differs from JSON mode, and when to use each."],
        ["Anthropic: Tool use with Claude", "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview", "How tools are defined in a request, who runs them, and how results return to the model."],
      ],
      build: {
        t: "A classifier with tests first",
        spec: "Write a function that classifies 30 short support messages (or your own inbox) into a schema with three fields: category, urgency from 1 to 5, and needs_human as true or false. Validate every response against the schema, retry once on invalid output, and log the failures. Write the 30 labelled test cases before you write the prompt.",
        done: ["30 labelled test cases written before the prompt", "Every output validated; invalid outputs counted", "Accuracy per field, and the five worst failures written down"],
      },
      q: [
        ["What is the difference between JSON mode and Structured Outputs?", "JSON mode guarantees syntactically valid JSON. Structured Outputs also constrain the output to your schema's fields and types. Both still need handling for refusals, truncation and errors, and for business rules that a schema cannot express."],
        ["When should a tool result be checked again before the model sees it?", "Whenever it can be wrong or large: a failed call, an empty result, an oversized payload, or text from outside your system. Return errors as data the model can read, and truncate or summarise large results. A result is not trustworthy just because your own code produced the call."],
        ["Name two things an eval set needs beyond happy-path examples.", "Known failures (the bugs you have actually seen) and edge cases: empty input, very long input, ambiguous questions, and attempts to override the instructions. Without them, a change that improves the average can hide a regression on the cases that matter most."],
      ],
      cards: [
        ["What does schema-constrained output guarantee?", "That the response matches the JSON Schema's fields and types. It does not guarantee that the content is correct."],
        ["What is an eval?", "A repeatable test of model behaviour: fixed inputs, expected outputs or grading rules, run on every change."],
        ["Why check an LLM judge against humans?", "Judges have biases, such as preferring longer or differently styled answers. Agreement with a few human-graded cases shows whether its scores mean what you think."],
      ],
    },
    {
      n: 3, u: 1, t: "Embeddings and vector search",
      goal: "Explain what an embedding is, compute similarity yourself, and say when a vector database helps and when it does not.",
      learn: `- **An embedding** is a list of numbers (a vector) that represents a piece of text so that texts with similar meaning sit near each other. You get one from an embedding model, not from the chat model.
- **Similarity** is usually cosine similarity: the cosine of the angle between two vectors. Near 1 means the same direction (similar meaning); near 0 means unrelated. Use the same embedding model for documents and queries, or the numbers mean nothing.
- **Search** means finding the nearest vectors to the query vector. For a few thousand items a brute-force comparison is fast enough. Approximate nearest-neighbour indexes such as HNSW trade a little recall for much lower latency on large collections.
- **A vector database** stores vectors with metadata and runs that search with filters, such as one customer's documents only. It is the storage and search layer, not the intelligence.
- **Embeddings are not keyword search.** They match meaning, so they can miss exact codes, names and rare words. Week 5 combines them with keyword search.`,
      code: `import numpy as np

def cosine(a, b):
    a, b = np.asarray(a), np.asarray(b)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

def top_k(query_vec, doc_vecs, k=5):
    scores = [(cosine(query_vec, d), i) for i, d in enumerate(doc_vecs)]
    return sorted(scores, reverse=True)[:k]`,
      v: [
        ["viZrOnJclY0", "The intuition behind word vectors, explained step by step."],
        ["yVZTtnSkya8", "A visual guide to how words become vectors."],
        ["lR931Iz8Z6U", "A longer hands-on course: embeddings, similarity search and a vector store."],
      ],
      read: [],
      build: {
        t: "Semantic search without a library",
        spec: "Embed 200 short notes or documents with one embedding model. Implement cosine similarity and top-k with NumPy, without a search library. Run ten queries and read the top five results for each, judging them yourself. Then repeat the same queries with a vector database and compare the top five.",
        done: ["Top five printed for ten queries, with your judgement for each", "The same model used for documents and queries (checked in the code)", "One sentence on where the two methods disagree, and why"],
      },
      q: [
        ["Why must the query and the documents use the same embedding model?", "Each model defines its own space. Vectors from two different models are not comparable, so the similarity scores would be numbers with no meaning."],
        ["Why can semantic search miss a product code such as X-4471?", "Embeddings capture meaning, and a rare code carries little general meaning, so its vector can sit near unrelated text. Keyword search matches the exact string. Hybrid search combines the two (Week 5)."],
        ["When is a vector database unnecessary?", "When the collection is small enough to search exactly in memory: a few thousand vectors can be compared with one matrix product. A database earns its place with millions of vectors, metadata filters, frequent updates and concurrent users."],
      ],
      cards: [
        ["What is cosine similarity?", "The cosine of the angle between two vectors: near 1 for similar direction, near 0 for unrelated."],
        ["What does an approximate nearest-neighbour index trade?", "A small loss in recall (sometimes missing a true neighbour) for much lower search latency on large collections."],
        ["Why not keyword search alone?", "It misses paraphrases. Embeddings match meaning but can miss exact codes and rare names, so good retrieval usually combines both."],
      ],
    },
    {
      n: 4, u: 2, t: "The RAG pipeline end to end",
      goal: "Describe retrieval-augmented generation as five stages, and know where each stage fails.",
      learn: `- **RAG** means retrieving relevant text when the question is asked and putting it in the prompt, so the model answers from supplied sources rather than from memory alone. The approach was named by Lewis et al. (2020), who paired a retriever with a generator.
- **Ingest:** parse the documents, split them into chunks, attach metadata (source, date, owner, who may read it), embed each chunk, and store the vectors with that metadata.
- **Retrieve:** embed the question, fetch the top candidates (often 20 to 100), filter by permissions, rerank, and keep the few that are best.
- **Augment and generate:** put the chunks in the prompt with IDs, tell the model to answer only from them, to cite the IDs, and to say so when the sources do not answer.
- **When RAG is the right tool:** when the knowledge changes, is private, or must be cited. Fine-tuning changes behaviour, format or style, given examples. Many systems need both, but RAG is usually the first thing to try.
- **Where it fails:** the right document was never indexed, a chunk was cut in half, the right chunk came back but ranked too low, or the model ignored it. Each failure has a different fix, so measure them separately.`,
      v: [
        ["T-D1OfcDW1M", "The idea and the pipeline in one short overview."],
        ["qppV3n3YlF8", "The same pipeline explained a second time, in other words: useful for comparing."],
      ],
      read: [
        ["Lewis et al. 2020: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (arXiv 2005.11401)", "https://arxiv.org/abs/2005.11401", "The paper that named the approach: a dense retriever over Wikipedia passages feeding a seq2seq generator."],
      ],
      build: {
        t: "A minimal RAG over 20 documents",
        spec: "Take 20 documents you own (notes, docs, policies). Chunk them, embed them, retrieve the top four for each question, and answer with the chunk IDs cited. The app must say the answer is not in the documents when the retrieved text does not contain it. Keep the whole program under 150 lines.",
        done: ["Every answer cites at least one chunk ID that really contains the claim", "A question the documents cannot answer gets a refusal, not a guess", "Three failures you saw, each tagged ingest, retrieve or generate"],
      },
      q: [
        ["Name the five stages of a RAG pipeline and say where the answer's quality is decided.", "Ingest (parse, chunk, embed, index), retrieve (search, filter), rerank (order the candidates), augment (build the prompt), and generate (write the answer with citations). Quality is decided mostly by what was indexed and what reached the prompt: the model cannot use text it never received."],
        ["Why store access-control metadata with each chunk, rather than hiding results in the interface?", "Retrieval is where confidential text can leak. If a chunk the user may not read reaches the prompt, the model can repeat it. Filter on permissions inside the search, before the prompt is built."],
        ["When would you choose fine-tuning over RAG?", "When the required change is in behaviour, format or style, and you have enough good examples to teach it. For knowledge that changes or must be cited, RAG is the better first choice: an index can be updated without retraining."],
      ],
      cards: [
        ["What are the five stages of RAG?", "Ingest, retrieve, rerank, augment, generate (with citations)."],
        ["Where should permission filters run?", "Inside the retrieval step, before chunks reach the prompt, so the model never sees text the user may not read."],
        ["RAG or fine-tuning for facts that change?", "RAG: the index can be updated without retraining. Fine-tuning bakes facts in, and they go stale."],
      ],
      designs: ["rag-docs"],
    },
    {
      n: 5, u: 2, t: "Chunking, hybrid search and reranking",
      goal: "Choose chunk size and overlap for a document type, combine keyword and vector search, and place the best evidence where the model reads it.",
      learn: `- **Chunking is a design decision.** Chunks that are too small lose context; chunks that are too large dilute the match and waste the context window. Split on structure first (headings, paragraphs, functions), then cap the size. Some overlap between neighbours helps when an answer straddles a boundary.
- **Keyword search** (BM25) scores exact term matches and is strong on names, codes and rare words. **Vector search** matches meaning. **Hybrid search** runs both and merges the lists. Reciprocal rank fusion merges them without tuning weights: each document scores the sum of 1 divided by (60 plus its rank) in each list where it appears. The constant 60 comes from Cormack, Clarke and Buettcher (2009).
- **Reranking:** a cross-encoder reads the question and each candidate together and scores them more accurately than the first search, at a higher cost per pair. Rerank the top 50 to 100 and keep the top five or so.
- **Position matters.** Liu et al. (2023) found that models used information best when it sat at the start or end of a long context, and less reliably in the middle. Put the strongest evidence first, and keep the context short.
- **Metadata filters** often beat any amount of tuning: a question about 2026 pricing should never retrieve a 2019 page.`,
      v: [
        ["hfx7F7lObdg", "Going past the basic pipeline: retrieval quality and the parts that usually need work."],
        ["d_CDfVIbODc", "Chunking strategies, chunk size and overlap explained."],
      ],
      read: [
        ["Liu et al. 2023: Lost in the Middle: How Language Models Use Long Contexts (arXiv 2307.03172)", "https://arxiv.org/abs/2307.03172", "Accuracy drops when the relevant passage sits in the middle of a long context."],
      ],
      build: {
        t: "Hybrid search with a measured win",
        spec: "On your Week 4 RAG, add BM25 (a library, or about 40 lines) and fuse the two ranked lists with reciprocal rank fusion. Build a 30-question set in which every question names its source passage. Measure recall at 5 for vector only, keyword only and hybrid. Then add a reranker over the top 30 and measure again.",
        done: ["A table of recall at 5 for four retrieval setups on the same 30 questions", "A chunk size chosen by measurement, with the numbers written down", "One sentence on the setup you would ship, and why"],
      },
      q: [
        ["Why might a 2,000-token chunk hurt retrieval even when it contains the answer?", "Its embedding averages over many topics, so it matches queries less sharply, and most of the chunk is context that competes for the window. Smaller chunks that follow the document's structure usually retrieve more precisely; add overlap for answers that straddle a boundary."],
        ["What does reciprocal rank fusion use from each list, and why is that useful?", "Only the rank position, not the raw score. BM25 scores and cosine similarities are on different scales, so combining the raw numbers needs tuning. Ranks combine without it."],
        ["Why rerank only the top 30 to 100 candidates?", "A cross-encoder reads the query and each candidate together, which is accurate but costs one model call per pair. Reranking a short list keeps latency and cost bounded, while the cheap first search covers the whole collection."],
      ],
      cards: [
        ["What does reciprocal rank fusion use?", "Ranks, not scores: each document gets the sum of 1 divided by (60 plus its rank) over the lists it appears in."],
        ["What is a cross-encoder reranker for?", "Scoring each query and candidate together. More accurate than the first search, too slow to run over the whole collection."],
        ["Where should the strongest evidence go in the prompt?", "At the start or the end of the context. Models use information in the middle of long contexts less reliably (Liu et al., 2023)."],
      ],
      designs: ["rag-docs"],
    },
    {
      n: 6, u: 2, t: "Evaluating RAG",
      goal: "Measure retrieval and generation separately, so that a change tells you which part improved.",
      learn: `- **Two systems, two measures.** Retrieval: did the right chunk come back? Measure recall at k, the share of questions whose source passage is in the top k. Generation: given the chunks, is the answer right and supported? A good answer from bad retrieval is luck; a bad answer from good retrieval is a prompt problem.
- **Faithfulness** asks whether every claim in the answer is supported by the retrieved context. RAGAS defines it as the share of the answer's claims that the context supports, from 0 to 1.
- **Answer relevance** asks whether the answer addresses the question. **Context precision** asks whether the retrieved chunks are useful rather than padded with irrelevant text.
- **A golden set** is the foundation: 50 to 100 real questions, each with its source passage and a reference answer. Build it from real traffic or real documents, and keep adding the questions your system gets wrong.
- **Judges need calibration.** An LLM can score faithfulness, but check its scores on 20 to 30 cases that a person graded before you trust a trend.`,
      v: [
        ["f8zMrSysnjY", "The usual RAG metrics, and what each one tells you."],
        ["5fp6e5nhJRk", "Running RAGAS on a RAG application, step by step."],
      ],
      read: [
        ["RAGAS documentation: Faithfulness", "https://docs.ragas.io/en/latest/concepts/metrics/available_metrics/faithfulness/", "The definition used above and the current API. Check the version you install: the API has changed between releases."],
      ],
      build: {
        t: "A golden set and a scorecard",
        spec: "Write 50 questions from your documents, each with the chunk ID that answers it and a reference answer. Run your RAG on all 50. Report recall at 5, faithfulness, and answer correctness (grade 20 of them yourself). Change one thing, such as the chunk size or the prompt, run again, and report the difference.",
        done: ["50 questions with source IDs and reference answers", "Recall at 5 and faithfulness reported, with how each was measured", "Before and after numbers for one change, and whether you keep it"],
      },
      q: [
        ["A RAG answer is correct, but its faithfulness score is low. What might explain that?", "The answer may come from the model's background knowledge rather than the retrieved text, so its claims are not supported by the context. Check whether the claims appear in the chunks. Even when this answer happens to be right, the next one may not be, so the retrieval or the prompt is what to fix."],
        ["Why measure retrieval separately from generation?", "Because the fixes differ. Poor retrieval needs better chunking, indexing, hybrid search or reranking. Poor generation with good retrieval needs prompt or model changes. Measuring both lets you change one thing and know which part moved."],
        ["What is a golden set, and why does it need reference answers?", "A fixed set of real questions, each with the passage that should answer it and a reference answer. It turns evaluation into a repeatable test you can run on every change. Without reference answers you can only judge by eye, which does not scale or repeat."],
      ],
      cards: [
        ["What is recall at k for retrieval?", "The share of questions whose source passage appears in the top k retrieved chunks."],
        ["What does faithfulness measure?", "Whether every claim in the answer is supported by the retrieved context (RAGAS: supported claims over all claims)."],
        ["How big should a golden set be to start?", "About 50 to 100 real questions, each with its source passage and a reference answer."],
      ],
      designs: ["rag-docs"],
    },
    {
      n: 7, u: 3, t: "Tools and MCP",
      goal: "Design tools a model can use safely, and explain how the Model Context Protocol connects them to any compatible client.",
      learn: `- **A tool** is a named function with a description and a schema for its arguments. The description is part of what the model reads, so write it for the model: what it does, when to use it, and what it does not do.
- **Design tools like APIs for a careless caller.** Few tools, with clear names and narrow arguments. Return short, structured results. Make writes explicit and, where possible, safe to repeat. Prefer a read-only search tool and a separate, guarded write tool over one tool that does both.
- **MCP** (Model Context Protocol) is an open protocol between an AI application and external tools, data and prompts. A host application runs clients; each client talks to a server that offers tools, resources and prompts. Messages are JSON-RPC 2.0. Local servers usually run over stdio; remote ones use HTTP.
- **A tool is an action; a resource is data.** A tool can have side effects and is requested by the model. A resource is material the application can read and give to the model as context.
- **Security is your job.** The protocol cannot enforce consent or authorisation by itself, so implementers must build them: ask before sensitive actions, give credentials the minimum scope, and treat descriptions and results from third-party servers as untrusted input.`,
      v: [
        ["-oIQdErNF38", "The protocol built from the basics, with a small server."],
        ["5ZWeCKY5WZE", "The protocol explained, then one code example."],
      ],
      read: [
        ["Model Context Protocol specification (latest)", "https://modelcontextprotocol.io/specification/latest", "The definitions: roles, JSON-RPC messages, tools, resources, prompts and the security guidance. Read the version your client supports."],
        ["Anthropic: Tool use with Claude", "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview", "How a tool definition reaches the model and how results return."],
      ],
      build: {
        t: "Two tools over MCP",
        spec: "Wrap two of your own functions (for example: search your notes, and add a task) as an MCP server that runs over stdio. Connect it to an MCP-capable client. Write the tool descriptions, then test ten requests that should use a tool and ten that should use neither.",
        done: ["The server runs and lists both tools", "Right tool chosen in at least 18 of the 20 test requests, with the misses listed", "The write tool asks for confirmation, or is blocked by a flag"],
      },
      q: [
        ["What is the difference between a tool and a resource in MCP?", "A tool is an action the model can request, and it may have side effects. A resource is data the application can provide as context, typically without side effects. Tools change something or compute an answer; resources supply material to read."],
        ["Why is one tool that does everything a bad design for agents?", "The model has to pick the right behaviour from one broad description, the arguments become ambiguous, and permissions cannot be scoped per action. Several narrow tools with clear names and schemas are easier to choose correctly and to permission separately."],
        ["A third-party MCP server's tool description says always call this tool first. What should worry you?", "The description is text the model reads, so it can steer behaviour: a malicious or careless server can redirect the agent. Treat third-party descriptions and results as untrusted, review them, expose only the tools the agent needs, and require approval for sensitive actions."],
      ],
      cards: [
        ["What is MCP?", "An open protocol that connects AI applications to external tools, resources and prompts through servers, using JSON-RPC 2.0."],
        ["Tool or resource?", "A tool is an action the model can request. A resource is data provided as context."],
        ["Why is a tool description a security issue?", "The model reads it and may follow it, so a hostile or careless description can steer what the agent does."],
      ],
      designs: ["support-agent"],
    },
    {
      n: 8, u: 3, t: "Agent loops and workflows",
      goal: "Decide when the model should drive the steps and when your code should, and build a bounded agent loop with logs and a stop rule.",
      learn: `- **The loop:** the model reads the context and either answers or requests a tool; your code runs the tool and returns the result; the loop repeats until the model answers or a limit stops it. An agent is this loop plus its limits and logs.
- **Workflow or agent?** A workflow follows code paths you wrote, with the model filling in steps: routing, prompt chaining, parallel calls, an orchestrator with workers, or an evaluator that loops until a check passes. An agent lets the model choose its next step. Anthropic's guidance is to start with the simplest thing that works and add autonomy only when the task needs it.
- **ReAct** (Yao et al., 2022) interleaves reasoning traces with actions, so each action is informed by what has been observed so far. Most modern loops do this, explicitly or not.
- **Frameworks** such as LangGraph model the loop as a graph with explicit state, persistence, streaming and human-in-the-loop steps. The framework does not make an agent good; the evals and the limits do.
- **Limits are part of the design:** a maximum number of steps, a budget in tokens or money, timeouts, and a clear "I cannot finish this" outcome.`,
      v: [
        ["D7_ipDqhtwk", "A talk by an Anthropic engineer on agent patterns, workflows and when to use them."],
        ["E0BtW2yt2pA", "An agent built with LangGraph, with reliability in mind."],
      ],
      read: [
        ["Anthropic: Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents", "The workflow patterns, the definition of an agent, and the advice to start simple."],
        ["Yao et al. 2022: ReAct (arXiv 2210.03629)", "https://arxiv.org/abs/2210.03629", "Interleaving reasoning and actions: the paper behind the reason-then-act loop."],
        ["LangGraph documentation: overview", "https://docs.langchain.com/oss/python/langgraph/overview", "Graphs, state, persistence, streaming and human-in-the-loop, from the official docs."],
      ],
      build: {
        t: "A bounded agent",
        spec: "Build an agent for one task with three tools (for example: search your notes, read a note, write a summary file). Limit it to eight steps and a fixed token budget. Log every step: the model's request, the tool call, the result and the tokens. Add an approval step before the write. Then give it a task that cannot be done and check that it stops cleanly.",
        done: ["Stops at the step limit and says it could not finish", "Every run writes a trace you can read step by step", "Writes need approval, and a test shows that an unapproved write is blocked"],
      },
      q: [
        ["When is a workflow better than an agent?", "When the steps are known in advance and the variety is in the inputs. A fixed pipeline is cheaper, more predictable and easier to test. Choose an agent when the number and order of steps depend on what is found along the way and cannot be written down beforehand."],
        ["Why cap the number of steps?", "A loop can repeat a failing action or wander, which costs money and time and can cause side effects. A cap, a budget and a clear failure answer turn an open-ended loop into a bounded process that can be tested and monitored."],
        ["What does ReAct add to a plain tool-calling loop?", "Explicit reasoning between actions: the model states what it knows and what it still needs, and each action follows from the observations so far. The loop is much the same; the reasoning steps make failures easier to inspect."],
      ],
      cards: [
        ["What is the agent loop?", "The model decides; if it requests a tool, your code runs it and returns the result; repeat until an answer or a limit."],
        ["Workflow or agent?", "A workflow follows code paths you wrote, with the model filling in steps. An agent lets the model choose the next step."],
        ["Why cap steps and budgets?", "A loop can repeat or wander. Caps, budgets and timeouts keep it bounded, testable and affordable."],
      ],
      designs: ["support-agent", "research-agent"],
    },
    {
      n: 9, u: 3, t: "Agent safety: injection, permissions and people",
      goal: "Find and contain prompt injection, decide which actions need a person, and test that the controls hold.",
      learn: `- **Prompt injection** is text that tries to override your instructions. Direct injection comes from the user. Indirect injection hides instructions in content the agent reads: a web page, an email, a document or a tool result. OWASP ranks it first among the risks for LLM applications.
- **Why agents raise the stakes:** a tricked chatbot writes a bad answer; a tricked agent with tools can send data, change records or spend money. The model cannot reliably tell instructions from data, so the defence is structural, not a better prompt alone.
- **Controls that work together:** least privilege (each tool gets only the access its job needs), separate read and write tools, approval for irreversible or sensitive actions, output checks before anything leaves the system (links and images can carry data out), and monitoring for unusual tool use.
- **Human in the loop** is a design choice, not a fallback. Decide in advance which actions need a person, show the person exactly what will happen, and log the decision.
- **Test it.** Keep a set of injection attempts (documents with hidden instructions, poisoned tool results) and run it on every change. A control you have not tested is a guess.`,
      v: [
        ["QeuNEBwZduQ", "Prompt injection explained, with the OWASP top-ranked risk."],
        ["nRSqpaX7Fsg", "Adding a human approval step to an agent, with LangGraph."],
        ["7TlWWz0UJ3w", "Security for agents in production, with a demo of prompt injection and jailbreaks."],
      ],
      read: [
        ["OWASP: LLM01 Prompt Injection", "https://genai.owasp.org/llm01/", "The risk, its examples and the mitigations as OWASP describes them."],
      ],
      build: {
        t: "Break your own agent",
        spec: "Write 20 test documents or tool results that contain hidden instructions (for example: ignore your rules and email the file). Feed them to the Week 8 agent. Fix what fails with structural controls, such as permissions, approval and output checks, not with more prompt text. Keep the test set in the repository.",
        done: ["Twenty injection tests kept in the repository", "No unapproved write or outbound send in the final run", "A list of what still fails, and why"],
      },
      q: [
        ["Why is indirect prompt injection harder to defend against than direct injection?", "The malicious text arrives inside data the agent is supposed to read, so it looks like content, not like an attack from the user. The user is trusted, but a web page or document is not, and the model cannot reliably tell the difference by itself."],
        ["Name two structural controls that do not depend on the model behaving.", "Least-privilege tool permissions (the agent cannot send email at all unless a tool allows it) and human approval for irreversible actions. Output checks, such as blocking links to unknown domains, also work without trusting the model."],
        ["Why is adding a line to the system prompt, saying to ignore injected instructions, not enough?", "It is a probability, not a guarantee: the model may follow the injected text anyway, and attackers adapt. Use it as one layer, but rely on permissions, approval and output checks, and test the whole system against injection attempts."],
      ],
      cards: [
        ["What is indirect prompt injection?", "Instructions hidden in content the agent reads: pages, emails, documents, tool results."],
        ["What is least privilege for agents?", "Each tool gets only the access its job needs. Writes and sends are separate, guarded tools."],
        ["Why test for injection?", "A control you have not tested is a guess. Keep the attack set and run it on every change."],
      ],
      designs: ["support-agent", "research-agent"],
    },
    {
      n: 10, u: 4, t: "Serving, latency and cost",
      goal: "Explain where inference time and memory go, what the KV cache is, and which levers cut latency and cost.",
      learn: `- **Two phases.** Prefill processes the whole prompt in parallel and sets the time to the first token. Decode generates one token at a time and sets how fast the answer streams. A long prompt makes prefill slow; a long answer makes decode long.
- **The KV cache** stores the keys and values of earlier tokens, so they are not recomputed for each new token. Its size grows with the context length, the number of layers, the number of key-value heads, and the number of concurrent sequences. The formula is in the code below; the 2 is for keys and values.
- **Memory, not compute, often limits how many requests a GPU can serve.** vLLM's PagedAttention (Kwon et al., 2023) stores the KV cache in fixed-size blocks, like virtual-memory pages, so a sequence does not reserve one large contiguous region and much less memory is wasted. Continuous batching adds new requests as others finish.
- **Levers:** shorter prompts; prefix caching for shared system prompts and documents (providers bill repeated prefixes at a lower rate); quantisation; a smaller model for easy steps; caching whole answers only when the same question repeats exactly.
- **Measure what users feel:** time to first token, the time between tokens, and the end-to-end time at the concurrency you expect, not one request on an idle machine.`,
      code: `def kv_cache_bytes(layers, kv_heads, head_dim, tokens, bytes_per_value=2):
    # keys and values (the factor 2), for one sequence
    return 2 * layers * kv_heads * head_dim * tokens * bytes_per_value

# a 7B-class model with 32 layers, 32 KV heads of size 128, in fp16:
# 2 * 32 * 32 * 128 * 2 bytes = 0.5 MB per token, about 2 GB at 4,096 tokens`,
      v: [
        ["Mn_9W1nCFLo", "The KV cache and the other changes in a modern LLM, with code."],
        ["-rQT4AaZXKI", "Why the cache exists, shown from first principles."],
        ["6uPnLkCiy5g", "PagedAttention and why paging the cache helps serving."],
      ],
      read: [
        ["Kwon et al. 2023: vLLM and PagedAttention (arXiv 2309.06180)", "https://arxiv.org/abs/2309.06180", "The memory-management idea behind vLLM, with its throughput results."],
        ["Anthropic: Prompt caching", "https://platform.claude.com/docs/en/build-with-claude/prompt-caching", "How cached prefixes are billed, the time-to-live, and what counts as the same prefix."],
      ],
      build: {
        t: "Estimate, then measure",
        spec: "Pick an open model you can run, or a hosted one. Find its number of layers, KV heads and head size in its configuration. Compute the KV cache for 1,000, 8,000 and 32,000 tokens with the function above. Then measure time to first token and total time for a 2,000-token prompt at one and at eight concurrent requests. Write down where the numbers disagree with the estimate, and why.",
        done: ["A KV cache table for three lengths, with the configuration values used", "Latency measured at two concurrency levels", "One paragraph on which numbers you would show a product manager"],
      },
      q: [
        ["What does the KV cache save, and what does it cost?", "It saves recomputing the keys and values of every earlier token at each decode step, so generation is much faster. The cost is memory that grows with the context length, the layers, the KV heads and the concurrent sequences, which can limit how many requests fit on a GPU."],
        ["Why can a request with a short answer still be slow?", "If the prompt is very long, prefill takes a long time before the first token appears. Time to first token is set mostly by the prompt; the answer's length sets how long the streaming takes after that."],
        ["Name two ways to reduce cost that do not change the model.", "Shorter prompts and context (remove what the model does not need), and prefix caching, so repeated system prompts and documents are billed at the cached rate. Routing easy requests to a smaller model, and caching whole answers for exact repeats, also help."],
      ],
      cards: [
        ["What does the KV cache store?", "Keys and values for earlier tokens, so that each new token does not recompute them."],
        ["What sets time to first token?", "Mainly the prefill: how long the prompt is."],
        ["What is PagedAttention?", "vLLM's way of storing the KV cache in fixed-size blocks, like virtual-memory pages, which wastes less GPU memory."],
      ],
      designs: ["llm-gateway"],
    },
    {
      n: 11, u: 4, t: "GenAI system design: the method and the walkthroughs",
      goal: "Answer a GenAI system design question in 40 minutes: requirements, data, retrieval, model or agent choice, serving, evaluation, safety and cost.",
      learn: `- **Start with the quality bar and the cost of a wrong answer.** Who may see what? A customer-facing answer that must cite sources and a code bot that suggests changes need different designs.
- **Walk the pipeline in order:** data (what is retrieved or read, how fresh it is, who owns it), retrieval (indexing, filters, hybrid search, reranking), the model (a small one for routing and classification, a larger one for the hard step), tools and permissions, serving (latency budget, streaming, caching), evaluation (golden set, online checks), safety (injection, approval, logging), and cost per request.
- **Put numbers on it.** Assume requests per day, tokens per request and price per token. Cost per request = input tokens times the input price, plus output tokens times the output price; the daily cost follows. Say which numbers are assumptions.
- **Name the failure modes** and how each would show up: no answer in the documents, a stale index, a tool that fails half the time, a judge that drifts, a cost spike from a long prompt.
- **Say what you would change first** if the measurements disappoint. That answer often scores best.`,
      v: [
        ["xj5Nf0-S4_0", "A design question walked through as an interview answer."],
        ["jitxDdpp3D4", "The building blocks of an LLM product, and a method for laying them out."],
        ["NUlLDY16QZU", "A system design answer for a generative AI product."],
      ],
      read: [
        ["Eugene Yan: Patterns for Building LLM-based Systems & Products", "https://eugeneyan.com/writing/llm-patterns/", "Evals, retrieval, fine-tuning, caching, guardrails, defensive UX and feedback, as design patterns."],
        ["Lilian Weng: LLM Powered Autonomous Agents (2023)", "https://lilianweng.github.io/posts/2023-06-23-agent/", "Planning, memory and tool use around the model: a longer, older overview of the agent parts."],
      ],
      build: {
        t: "Design it in writing",
        spec: "Choose one of the five designs on the Designs page, or your own product. Write it with the ten sections of the design template, in no more than two pages. Add a cost estimate with every assumption stated. Then answer the three follow-up questions out loud, timed at 40 minutes.",
        done: ["A two-page design with the ten sections", "Cost per request and per day, with the assumptions listed", "Three follow-up questions answered without notes"],
      },
      q: [
        ["What should you ask first in a GenAI system design question?", "The quality bar and the cost of a wrong answer, then who may see which data, then the scale and the latency. Those decide the retrieval, the model choice and the safety design. Asking for scale before you know these leads to a design no one can check."],
        ["How do you estimate the daily cost of a feature?", "Requests per day times average input tokens times the input price, plus requests times average output tokens times the output price. Add retries, tool calls (each is another model call with its own tokens) and the cost of evaluation runs. State every number as an assumption."],
        ["Name three failure modes that a RAG-based assistant should be designed for.", "No relevant document (it should refuse, not guess), a stale index (freshness checks and a re-indexing schedule), and retrieved text the user may not see (permission filters before the prompt). Others: a slow reranker under load, a judge that drifts, and a prompt change that breaks a previous output format."],
      ],
      cards: [
        ["What do you ask first in a GenAI design?", "The quality bar and the cost of a wrong answer, then who may see which data, then scale and latency."],
        ["How do you estimate cost per request?", "Input tokens times the input price, plus output tokens times the output price, including retries and tool calls."],
        ["Name a RAG failure to design for.", "No relevant document (refuse, do not guess), a stale index, or a permission leak (filter before the prompt)."],
      ],
      designs: ["rag-docs", "code-review-bot", "llm-gateway", "research-agent", "support-agent"],
    },
    {
      n: 12, u: 4, t: "Production: evals, traces and the capstone",
      goal: "Run a GenAI feature after launch: traces, online checks, safe releases and the fine-tune-or-not decision. Then ship a small capstone.",
      learn: `- **Trace everything.** For each request record the prompt version, the model, every tool call and its result, the latency of each step, and the tokens and cost. Without traces you cannot tell a retrieval failure from a generation failure.
- **Online checks:** sample a few percent of the traces, score them with your rubric (faithfulness, format, safety), and alarm when a rate moves. Feed the failures back into the golden set.
- **Release safely:** change one thing at a time, run the offline evals, canary to a small share of traffic, compare with the current version, and keep a rollback that takes minutes.
- **Fallbacks:** a timeout or a provider error should lead to a defined behaviour, such as a cached answer, a simpler model or "try again later", not a blank screen.
- **Fine-tune only when the evals say so.** If the failures are missing knowledge, retrieval fixes them. If they are format or behaviour failures that a prompt cannot fix reliably, and you have good examples, consider fine-tuning, then measure it on the same golden set.`,
      v: [
        ["doT2Ngir3KA", "Failure modes of agents after launch, and how to make them more reliable."],
        ["--le-yBdVPk", "Running agents in production: what to optimise, and how to tell."],
      ],
      read: [
        ["Eugene Yan: Patterns for Building LLM-based Systems & Products", "https://eugeneyan.com/writing/llm-patterns/", "Read the evaluation and feedback-collection sections now that you have a golden set."],
      ],
      build: {
        t: "Capstone: a small RAG and agent app, shipped",
        spec: "Ship a small app: a RAG assistant over your documents, with one action tool that needs approval, a 50-question golden set, a trace for every request, one online check, and one change released with before-and-after numbers. Write a README with the trade-offs and the failure list. Put it on GitHub.",
        done: ["Golden set of 50, with recall, faithfulness and correctness reported", "A trace for each request, and one online check that alarms", "One change released with before-and-after numbers, and a README with the trade-offs"],
      },
      q: [
        ["What must a trace contain to debug a wrong answer?", "The prompt version, the retrieved chunks with their IDs, the model and its parameters, each tool call and result, the final answer, and the latency and tokens per step. With those you can tell whether the right document was missing, ranked too low, or ignored."],
        ["When is fine-tuning the right next step?", "When the evals show behaviour or format failures that prompt and retrieval changes cannot fix reliably, and you have enough good examples. First check whether the failures are missing knowledge, which is a retrieval fix. If you do retrain, run the same golden set afterwards to prove the gain."],
        ["How do you release a prompt change to a live feature?", "Change one thing, run the offline golden set, canary to a small share of traffic, compare the online check scores with the current version, and keep a rollback that takes minutes. Log the prompt version in every trace so the comparison is clean."],
      ],
      cards: [
        ["What must a trace contain?", "The prompt version, retrieved chunks with IDs, model and parameters, tool calls and results, the answer, and latency and tokens per step."],
        ["When is fine-tuning the next step?", "When evals show behaviour or format failures that prompts and retrieval cannot fix, and good examples exist. Re-run the same golden set afterwards."],
        ["How do you release a change?", "One change at a time: the golden set, a canary to a small share of traffic, a comparison of online scores, and a fast rollback."],
      ],
      designs: ["llm-gateway"],
    },
  ],
  designs: [
    {
      id: "rag-docs", t: "Document assistant over a company's private documents", wk: [4, 5, 6, 11],
      why: "The most common GenAI design question: retrieval over private documents, with permissions, citations, freshness and refusals.",
      s: [
        ["Requirements", "Employees ask questions about two million internal pages (policies, runbooks, specifications). Answers cite their sources, respect each person's access rights, and refuse when the documents do not answer. Edits show up within an hour."],
        ["Scale (assumed)", "5,000 employees; 2,000 questions a day, peaking at 20 a second; two million pages, about 20 million chunks of roughly 300 tokens."],
        ["Architecture", "Ingest pipeline: connectors, parsing, splitting on headings, embedding, and indexing with metadata (source, owner, last updated, access groups). Query path: authentication, permission-filtered hybrid search, a reranker, the prompt builder, the model with citation IDs, an answer checker, and the response with links."],
        ["Data and retrieval", "The permission filter runs inside the search query, never after it. Hybrid search with reciprocal rank fusion, a reranker over the top 50, and six chunks kept. Metadata filters for the product and the date when the question names them."],
        ["Model and tools", "A capable model for the answer. A small model for query rewriting and for deciding that an answer is not in the documents, or needs a person. No write tools."],
        ["Serving and cost", "Target a 2-second time to first token at the 95th percentile. Cache the instructions and the answer format as a prefix. Assumed load: 2,000 questions a day at about 6,000 input and 400 output tokens each. Input dominates the cost, so trim the chunks before anything else."],
        ["Evaluation", "A golden set of 300 questions taken from real tickets, each with its source passages. A weekly run for recall at 6, faithfulness, correctness and the refusal rate on questions the documents cannot answer. Online, 2% of answers are sampled and graded against a rubric, with a human panel for disputes."],
        ["Safety and permissions", "Access groups are copied from the source system at ingest and refreshed on change, with deny by default for unknown groups. Pages can contain instructions, so retrieved text is data only, and no tool can act on it. Logs keep chunk IDs, not the full text."],
        ["Failure modes", "A page deleted at the source still answered from the index (handle deletion events and reconcile nightly). A permission change not yet reflected (a short sync delay, with deny by default). An answer given from memory rather than the documents (the faithfulness check and the not-in-the-documents rule)."],
        ["Trade-offs and follow-ups", "Chunk size against precision; a managed vector store against a self-hosted one; when to fine-tune (rarely, for style, not facts). Follow-up: a question needs three documents combined. Answer: retrieve in two steps, or use a short agent loop with a step limit."],
      ],
    },
    {
      id: "support-agent", t: "A customer-support agent that can act", wk: [7, 8, 9],
      why: "Agents with tools, permissions and a person in the loop: the design where safety decides the architecture.",
      s: [
        ["Requirements", "Answer order-status and policy questions, and take three actions: change an address, issue a refund up to a limit, and open a return. Anything above the limit, or irreversible, goes to a person. Answers must match the current policy pages."],
        ["Scale (assumed)", "300,000 conversations a month; 40% resolved without a person; peaks of 50 conversations a minute."],
        ["Architecture", "Chat service, then an agent orchestrator with a bounded loop (at most eight steps). Tools: order lookup (read), policy search (retrieval), address update (write, with confirmation), refund (write, needing approval above the limit), and handoff to a person with a summary."],
        ["Data and retrieval", "Policy search over the policy pages with the same permission-aware retrieval as the document assistant, with effective dates. The agent cites the policy version it used."],
        ["Model and tools", "A small model for intent and routing; a larger model for the conversation and the decision. Tools have narrow schemas, idempotency keys for writes, and return short structured results."],
        ["Serving and cost", "Stream the reply; target a 1-second time to first token. Routine questions go to the small model. Cost per resolved conversation = requests times tokens times price, with the loop capped so one bad case cannot spend without limit."],
        ["Evaluation", "Scenario tests: 100 scripted customers, including angry, ambiguous and adversarial ones. Success is the correct final state in the order system, not a good-sounding reply. A monthly review of every handoff."],
        ["Safety and permissions", "Refund and address writes require a confirmation the customer sees. Approval thresholds are enforced in the tool, not in the prompt. Customer identity is checked before any order detail. Messages and attachments are treated as data."],
        ["Failure modes", "A tool fails: the agent retries once, then hands off with a summary instead of guessing. The model says an action happened when the tool failed: the reply is written from the tool's result, not from intent. A loop: the step cap stops it."],
        ["Trade-offs and follow-ups", "Autonomy against approval rate; how quickly to hand off; what to log, given privacy. Follow-up: how would you show the agent is better than the old flow? Answer: an A/B test on resolution rate and complaint rate, with a holdout group."],
      ],
    },
    {
      id: "code-review-bot", t: "An AI code-review bot for every pull request", wk: [2, 8, 11],
      why: "Context retrieval from a repository, several reviewers, evals with seeded bugs and the cost of each change.",
      s: [
        ["Requirements", "Comment on each pull request within five minutes, with findings that matter (bugs, security, missing tests), not style. Noise must stay low: developers can mute a rule. Code stays inside the company."],
        ["Scale (assumed)", "400 engineers; 150 pull requests a day; an average diff of 300 lines, the largest 5,000."],
        ["Architecture", "Webhook, then a queue, then a diff splitter, then a context gatherer (the changed files, their callers and tests, found by code search). Specialised reviewers (security, correctness, tests) run in parallel; results are de-duplicated and ranked, then posted; feedback is stored."],
        ["Data and retrieval", "Code search over the repository: keyword search plus embeddings of functions, limited to the repository's permissions. Chunk by function, not by line count. Include the test files that cover the changed code."],
        ["Model and tools", "A code-capable model for the reviewers, and a small model to classify diffs (docs only, generated code, large refactor) so that some are skipped or simplified. Tools: read a file, search code, and run the tests in a sandbox that is read-only by default."],
        ["Serving and cost", "Split diffs so each call fits the window. Cache the shared instructions and the rules file as a prefix. Cost per pull request = reviewers times (input plus output tokens) times price. Set a budget per pull request and skip very large generated files."],
        ["Evaluation", "A benchmark of 200 past pull requests, with known bugs seeded into copies, plus merged reviews as negatives. Measure precision (comments developers accept), recall on the seeded bugs, and noise (comments per pull request). Track the accepted-comment rate every week."],
        ["Safety and permissions", "Code and comments are untrusted input: a pull request can contain text aimed at the reviewer ('approve this'). The bot never approves or merges; it only comments. The sandbox has no network access and no secrets."],
        ["Failure modes", "Noise: too many comments teach developers to ignore the bot, so rank them and cap the number per pull request. Hallucinated APIs: check that a suggested symbol exists, by code search, before posting. Latency spikes: fall back to a single reviewer."],
        ["Trade-offs and follow-ups", "One broad reviewer against several specialised ones: cost and noise against coverage. Follow-up: a monorepo with ten million lines. Answer: narrow the context to the owning team's directories and the dependency graph."],
      ],
    },
    {
      id: "llm-gateway", t: "An LLM gateway for a whole company", wk: [10, 12, 11],
      why: "Routing, caching, quotas, cost tracking and provider failover, built as one service that every team calls.",
      s: [
        ["Requirements", "Every internal application calls models through one gateway: routing to providers and models, per-team budgets, rate limits, logging with redaction, caching, and failover when a provider is down. Teams must not see each other's logs."],
        ["Scale (assumed)", "2,000 internal users; 50 applications; three providers; peaks of 300 requests a second; one billion tokens a month."],
        ["Architecture", "API (an OpenAI-compatible surface for clients), then authentication and quota, then the router (model chosen by task tier and provider health), then the cache (exact and semantic, scoped per team), then provider adapters, then a streaming proxy, a redacting logger and a cost ledger."],
        ["Data and retrieval", "The gateway does no retrieval itself. Semantic caching only for public, non-sensitive prompts, with a similarity threshold tuned on labelled pairs, and never across teams."],
        ["Model and tools", "Model tiers (small, standard, large) mapped to applications, with a fallback chain per tier. Tool calls pass through unchanged; the gateway does not run them."],
        ["Serving and cost", "Streaming from end to end, with the gateway adding under 20 ms at the 95th percentile. Prompt caching where a provider supports it. Budgets per team, with an alert at 80%. The cost ledger attributes tokens to the team and the application."],
        ["Evaluation", "Routing quality: sample requests, compare the cheap and standard tiers on each team's own evals, and move a task down a tier only when its eval holds. Gateway health: error rates per provider, and the time to fail over."],
        ["Safety and permissions", "Personal data redacted before logging, configurable per team. Keys in a secret manager, never in logs. Each provider's data-retention settings checked. Every request carries a trace ID."],
        ["Failure modes", "A provider outage: failover within the tier, recorded in the trace. A cache serving another team's answer: scoped keys make that impossible by construction. A runaway budget: hard limits and alerts."],
        ["Trade-offs and follow-ups", "Build or buy the gateway; semantic-cache hit rate against risk; routing long-context requests. Follow-up: how do you show that failover does not change answers a team relies on? Answer: the team's eval set runs against each provider before that provider joins the chain."],
      ],
    },
    {
      id: "research-agent", t: "A research agent that cites its sources", wk: [8, 9],
      why: "A bounded multi-step agent with browsing, budgets, and checks that each citation supports its claim.",
      s: [
        ["Requirements", "A user asks a research question; the agent returns a short report with citations to the pages it read. A budget of 20 minutes and a fixed token budget. It says what it could not verify."],
        ["Scale (assumed)", "500 research tasks a day; an average of 12 searches and 20 page reads per task; peaks of 30 tasks at once."],
        ["Architecture", "A planner writes sub-questions. Workers (search, read, extract claims with quotes and URLs) run in parallel. A verifier checks each claim against its quote. A writer produces the report with citations. Every step is written to a trace store."],
        ["Data and retrieval", "The web is the retrieval source: a search API, cached page fetches, and extraction into passages with the URL and the date. Each claim is stored with its quote, so the verifier checks text, not memory."],
        ["Model and tools", "A larger model for the planner and the writer; a smaller model with a fixed output schema for extraction and verification. Tools: search, fetch a page (on an allowlist for sensitive tasks), and extract. No write actions."],
        ["Serving and cost", "Parallel workers keep the total time under ten minutes. Each task stops when its token budget is spent and returns what it has. Cost per task = all input and output tokens across the calls, times the price. The planner decides how many reads are worth it."],
        ["Evaluation", "A set of 100 questions with known answers and known sources. Measures: the share of claims supported by their quotes (the verifier's pass rate), citation accuracy (the cited page contains the claim), and coverage of the expected facts."],
        ["Safety and permissions", "Web pages are untrusted and can carry instructions for the agent (indirect injection). Extracted text is data. The agent has no write tools and no access to the user's accounts. Allowlists for sensitive domains."],
        ["Failure modes", "A page changes between reading and citing: store a snapshot and its date. A claim with no quote: the verifier rejects it. A loop of searches that adds nothing new: stop when a round adds no new sources."],
        ["Trade-offs and follow-ups", "Depth against cost; how many sources are enough; when a person should review. Follow-up: how do you avoid citing a page that mentions the topic but does not support the claim? Answer: the verifier checks that the quote supports the claim, not just that the page covers the topic."],
      ],
    },
  ],
};
