# M6 W4 applied track: RAG retrieval from scratch

RAG is the most-asked topic in AI-engineer interviews, and most RAG failures are retrieval failures.
Build the retrieval half yourself, with no vector database or framework:

1. `chunk_fixed`: sliding-window chunks. The stride is `size - overlap`, and the tail is never dropped.
   Two bugs people often ship are using `overlap` as the stride and losing the last partial chunk.
2. `chunk_recursive`: split at paragraphs, then lines, then sentences, then words, then hard cuts, and
   merge the pieces greedily. It is lossless, so `"".join(chunks) == text`.
3. `BM25`: Okapi BM25 with the always-positive idf. It wins on exact matches (error codes, IDs, names)
   where embeddings fail.
4. `dense_search`: cosine top-k. This is what every vector database does, minus the index (that is the M7 W1 kit).
5. `rrf`: Reciprocal Rank Fusion for hybrid search. The tests show what `k` does: at `k = 60`, a doc that
   both retrievers found beats one that only a single retriever found.
6. `mmr`: Maximal Marginal Relevance. It drops near-duplicate chunks so the context window holds
   different evidence.
7. Metrics: `recall_at_k`, `mrr`, `ndcg_at_k` (graded), and `average_precision` (what "context precision" measures).

Then use it. Build a 200-question retrieval eval over a real corpus (your notes, a docs site, or arXiv
abstracts). Report recall@5 and nDCG@10 for BM25, dense, hybrid (RRF) and hybrid + a cross-encoder
reranker, with the bootstrap CIs from this week's eval-stats kit.

Read alongside: Lewis et al. 2020 (RAG), Robertson & Zaragoza 2009 (BM25), Cormack et al. 2009 (RRF),
Carbonell & Goldstein 1998 (MMR), Liu et al. 2023 ("Lost in the Middle").

`pytest -q`. Requirements: `numpy`, `pytest`.
