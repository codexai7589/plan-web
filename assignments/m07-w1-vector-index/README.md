# M7 W1 applied track: vector search internals

"Which index would you use for 100M vectors, and why?" Answer it from code you have written. In NumPy:

1. `sq_dists`, `brute_force`, `recall_at_k`: the ground truth and the metric.
2. `kmeans`: Lloyd's algorithm with a fixed initialization.
3. `IVF`: cluster the data and scan only `nprobe` cells. The tests check that recall never drops as
   `nprobe` grows, and that probing every cell is exact.
4. `PQ`: product quantization. 256 bytes become 8, and distances come from a lookup table (ADC). It is the
   same codebook idea as the int4 group quantization in M7 W3.
5. `pq_rerank`: take a PQ shortlist, then re-rank it with exact distances (the refine step of IVF-PQ / ScaNN).
6. `NSW`: a navigable small-world graph and its best-first search with `ef`, i.e. one layer of HNSW.
   It reaches recall ≥ 0.9 while computing far fewer distances than brute force.

Then benchmark against FAISS (`IndexFlatL2`, `IndexIVFFlat`, `IndexIVFPQ`, `IndexHNSWFlat`) on 1M
SIFT or embedding vectors. Plot recall@10 against queries per second, and record memory per vector.
Write the answer to "100M vectors, p99 < 50 ms, 64 GB RAM per node": which index, how many shards,
and how you would handle updates and deletes. Mention DiskANN for when the vectors don't fit in RAM.

Read alongside: Jégou et al. 2011 (product quantization), Malkov & Yashunin 2016 (HNSW), Johnson et al.
2017 (billion-scale search on GPUs, the FAISS paper), and the FAISS wiki page "Guidelines to choose an index".

`pytest -q`. Requirements: `numpy`, `pytest`.
