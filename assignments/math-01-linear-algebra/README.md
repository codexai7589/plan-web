# Math kit 1: linear algebra

The math block of weeks 1 and 9 (and the depth pass in week 77), as code you can check. Do the problems on
paper first, then make each function pass:

1. **Matmul two ways**: `matmul_dots` (row · column) and `matmul_outer` (a sum of rank-1 outer products).
   Same answer, two pictures; the second one is how you'll read LoRA and low-rank updates.
2. **Projections**: onto a line, then onto a column space via the normal equations. The tests check that
   the error is orthogonal to the space.
3. **Gram-Schmidt → QR → least squares**: `gram_schmidt`, `back_substitute`, `lstsq_normal`, `lstsq_qr`.
   The depth test shows why libraries avoid forming XᵀX: cond(XᵀX) = cond(X)².
4. **Determinant by elimination** with partial pivoting (count the row swaps).
5. **Power iteration** for the top eigenpair of a symmetric matrix.
6. **Eckart–Young**: the best rank-k approximation from the SVD, and its error = the dropped singular values.
7. **Depth (week 77)**: `pinv_svd` and `condition_number` (tests named `test_depth_*`; run `pytest -k depth`).

Watch the week's math videos first (3Blue1Brown and Vizuara's Foundations for ML), then write each
function from a blank mind. `pytest -q`. Requirements: `numpy`, `pytest`.
