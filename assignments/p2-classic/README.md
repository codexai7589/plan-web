# Phase 2 kit: classical ML depth (week 76)

`classic.py`, one module for the CS229 classics that interviews still ask about:

- kernels (linear, RBF) and an SVM trained with the simplified SMO algorithm from the CS229 handout. The linear SVM finds the max-margin direction, with support vectors on the margin; the RBF SVM separates circles that a linear one cannot
- Gaussian discriminant analysis, with the logistic form of p(y|x) checked against Bayes' rule
- Bernoulli naive Bayes with Laplace smoothing, computed in log space (2000 features, no underflow)
- PCA by SVD (it matches the covariance eigenvectors, and all components reconstruct exactly)
- whitening and FastICA: three mixed signals unmixed (up to sign and order)
- EM for a full-covariance Gaussian mixture: the log-likelihood never decreases

`pytest -q`. Requirements: `numpy`, `pytest`.
