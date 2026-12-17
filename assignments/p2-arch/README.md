# Phase 2 kit: architectures beyond the transformer (weeks 73–75)

| Module | Week | What you implement |
|---|---|---|
| `ssm.py` | 73 | the matrix exponential (scaling and squaring), ZOH and bilinear discretization, the recurrent scan and the convolution kernel (they agree to 1e-9), an FFT causal convolution, the S4D Vandermonde kernel, Mamba's selective scan (a large step forgets the past), and a parallel scan that matches the sequential one |
| `ssl_losses.py` | 74 | SimCLR's NT-Xent, InfoNCE (log N with no signal), BYOL's loss, the EMA teacher, DINO's centering (stops collapse) and sharpening, MAE's random masking, and a ridge linear probe. Named `ssl_losses` because `ssl` is a Python standard-library module |
| `gnn.py` | 75 | GCN's normalized adjacency, GCN, GraphSAGE (mean), GAT and GIN layers (all permutation-equivariant, tested), smoothing on a two-community graph, PageRank, and 1-WL color refinement: two triangles and a hexagon look the same to it, and so to GIN |

After a module passes, do the week's full build in PyTorch (a tiny SimCLR on CIFAR-10, node classification on Cora). `pytest test_gnn.py -q` for one module, `pytest -q` for all. Requirements: `numpy`, `pytest`.
