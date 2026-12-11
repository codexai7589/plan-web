# M2 W2: normalization layers, PCA, k-means

- `batchnorm_forward/backward` in NumPy (derive the backward on paper; it is the classic interview derivation).
- `layer_norm` and `rms_norm` in PyTorch, matched to `F.layer_norm` / `F.rms_norm`.
- `pca` via SVD, `kmeans` with k-means++ init.

`pytest -q`. Requirements: `numpy`, `torch`, `pytest`.
