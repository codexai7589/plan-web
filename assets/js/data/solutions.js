/* Answers, so nothing has to be looked up elsewhere.
 *   PLAN.solutions  week → one [video, answer] per math problem (same order as math.p). video = the YouTube ID
 *                   (library.js) where that derivation is worked on screen, "" if no video works it.
 *                   Answer lines are separated by \n; Markdown inline syntax as in md.js.
 *   PLAN.checkAnswers week → one model answer per self-check question (same order as chk).
 *   PLAN.flagshipPlans one concrete experiment plan per example flagship (same order as PLAN.flagships in plan.js).
 * Try each problem first: the answers sit behind a "Worked answer" / "Model answer" toggle.
 */
window.PLAN = window.PLAN || {};

PLAN.solutions = {
  "1": [
    ["XkY2DOUCWMU","Example: A = [[1,2,0],[0,1,3]] (2×3), B = [[1,0],[0,1],[1,1]] (3×2). Each entry of AB is row i of A · column j of B: AB = [[1+0+0, 0+2+0],[0+0+3, 0+1+3]] = [[1,2],[3,4]], a 2×2 because the inner 3s cancel.\nWhat B does: it sends e₁ to (1,0,1) and e₂ to (0,1,1), so it maps the plane R² onto a tilted plane through the origin inside R³ (rank 2, nothing is lost)."],
    ["wBW1Y8NCc9s","(a) C[i,j] = Σ_k A[i,k]·B[k,j]: row i dotted with column j.\n(b) C = Σ_k (column k of A)(row k of B): each term is an m×n rank-1 outer product.\nNumPy: `sum(np.outer(A[:,k], B[k]) for k in range(A.shape[1]))` and `np.array([[A[i] @ B[:,j] for j in range(n)] for i in range(m)])` both pass `np.allclose(·, A @ B)`. View (b) is how weight gradients look: dW = Xᵀ·dY is a sum of one outer product per example."],
    ["","Rules: align shapes from the right; each pair must be equal or one of them 1; matmul contracts the last axis of the left with the second-to-last of the right.\nExamples: (B,T,C)@(C,H) → (B,T,H) · (B,T,C)+(C,) → (B,T,C) · (B,1,C)+(1,T,C) → (B,T,C) · (3,1)+(4,) → (3,4) · (2,3)+(3,2) → error · `einsum('bij,bjk->bik')` → (B,I,K) · `einsum('bhtd,bhsd->bhts')` → (B,H,T,S), the attention scores · `einsum('i,i->')` → scalar · `einsum('i,j->ij')` → (I,J) · `x.sum(-1, keepdims=True)` on (B,T,C) → (B,T,1).\nWrite each prediction first, then print `.shape`."],
  ],
  "2": [
    ["VFg7WlMlIQs","Let z = wx + b and s = σ(z), with σ'(z) = σ(z)(1 − σ(z)). Chain rule: ∂s/∂w = s(1 − s)·x and ∂s/∂b = s(1 − s).\nCheck: w = 0.5, x = 2, b = −1 gives z = 0, s = 0.5, so ∂s/∂w = 0.25·2 = 0.5 and ∂s/∂b = 0.25. The central difference (σ(z(w+h)) − σ(z(w−h)))/2h with h = 1e−5 gives 0.50000."],
    ["ZTbTYEMvo10","∇f = (∂f/∂x, ∂f/∂y) = (2xy, x² + cos y). At (1, 0) it is (0, 2): straight up the y-axis.\nOn the plot the arrows are perpendicular to the contour lines, point uphill, and are longer where the contours are closer together. Use `plt.contour` for the levels and `plt.quiver` for the arrows on a grid."],
    ["ghe3sK5d4ME","ŷ = Xw with X: N×D and w: D; L = (1/N)‖Xw − y‖². Let r = Xw − y (length N).\ndL = (2/N)·rᵀdr = (2/N)·rᵀX·dw ⇒ ∇_w L = (2/N)·Xᵀ(Xw − y), shape (D×N)(N) = D.\nSetting it to zero gives the normal equations XᵀXw = Xᵀy."],
  ],
  "3": [
    ["Dn6b9fCIUpM","Gaussian: y ~ N(f(x), σ²) ⇒ −log p(y) = (y − f)²/(2σ²) + ½log(2πσ²). With σ fixed, minimizing the sum over the data is minimizing Σ(y − f)²: MSE.\nBernoulli: p(y) = pʸ(1 − p)¹⁻ʸ ⇒ −log p(y) = −[y log p + (1 − y) log(1 − p)]: binary cross-entropy.\nCategorical with p = softmax(z): p(y = k) = p_k ⇒ −log p(y) = −z_y + log Σ_j e^{z_j}: softmax cross-entropy.\nIn all three, maximizing the likelihood of independent data = minimizing the average negative log-likelihood."],
    ["mhX9ktDPZrw","Prevalence 1%, sensitivity 99%, false-positive rate 5%.\nP(+) = 0.99·0.01 + 0.05·0.99 = 0.0099 + 0.0495 = 0.0594.\nP(sick | +) = 0.0099/0.0594 ≈ 0.167: about 17% despite a '99% accurate' test, because healthy people far outnumber sick ones.\nSimulation: `sick = rng.random(n) < 0.01`; positives with probability 0.99 if sick and 0.05 if not; `sick[pos].mean()` ≈ 0.167 for n = 10⁶."],
    ["A2syTqforPM","Bernoulli(p): E[X] = p, E[X²] = p ⇒ Var = p − p² = p(1 − p), largest at p = ½.\nCategorical as a one-hot vector X: E[X] = p and Cov(X) = diag(p) − ppᵀ, so Var(X_k) = p_k(1 − p_k) and Cov(X_j, X_k) = −p_j·p_k.\nIf the outcomes are numbers v_k: E = Σ p_k v_k and Var = Σ p_k v_k² − (Σ p_k v_k)²."],
  ],
  "4": [
    ["lWzo8CajF5s","Unroll with m₀ = 0: m_t = (1 − β)·Σ_{i=1..t} β^{t−i} g_i. The weights sum to (1 − β)(1 + β + … + β^{t−1}) = 1 − β^t < 1.\nWith a constant gradient g: m_t = (1 − β^t)·g, biased toward 0 early (β = 0.9 ⇒ m₁ = 0.1g).\nFix: m̂_t = m_t/(1 − β^t), which equals g here. The correction fades as β^t → 0."],
    ["AeRwohPuUHQ","∇f = (2x, 20y), so GD multiplies x by (1 − 2·lr) and y by (1 − 20·lr) each step. Stable iff |1 − 20·lr| < 1 ⇒ lr < 0.1.\nlr = 0.01: smooth but slow in x. lr = 0.09: y flips sign every step (the zig-zag across the valley) while x crawls. lr = 0.11: y diverges.\nWhy: one learning rate must serve two curvatures (2 and 20, condition number 10). It overshoots the steep direction and is too small for the flat one."],
    ["JXQT_vxqwIs","Adam's step is lr·m̂/(√v̂ + ε). Multiply every gradient by c: m̂ scales by c and √v̂ by |c|, so the step is unchanged.\nFor a steady gradient g: m̂ ≈ g and √v̂ ≈ |g| ⇒ step ≈ lr·sign(g), size ≈ lr whatever the gradient's scale. With noisy gradients |m̂| < √v̂, so steps are smaller than lr."],
  ],
  "5": [
    ["zrEyxfl2-a8","Expected: degree 1 underfits (train and test error both high); degree 3 is close to the true curve (both low); degree 9 overfits (train error near 0, test error large, wild wiggles between the points).\nTrain error always falls with degree; test error is U-shaped. Use `np.polyfit` on 15 points of sin(2πx) + noise and evaluate on 1,000 fresh points."],
    ["","MAP maximizes log p(w|D) = log p(D|w) + log p(w) + const.\nGaussian likelihood and prior w ~ N(0, τ²I): −log p(w|D) = (1/2σ²)·Σ(y_i − wᵀx_i)² + (1/2τ²)·‖w‖² + const.\nMultiply by 2σ²: Σ(y_i − wᵀx_i)² + λ‖w‖² with λ = σ²/τ². So L2 regularization is MAP with a Gaussian prior; a tighter prior (smaller τ) means a larger λ. (A Laplace prior gives L1.)"],
    ["o7zzaKd0Lkk","One split's estimate depends on which points happened to land in the test set, so it has high variance, and it trains on only part of the data. k-fold averages k estimates and tests on every point exactly once, so the variance drops.\nSimulation: 200 times, draw fresh data and compute a single 80/20 estimate and a 5-fold estimate. The spread (std) of the 5-fold estimates is clearly smaller. It doesn't drop by a full factor of k because the folds share training data, so their estimates are correlated."],
  ],
  "6": [
    ["5DUQ3-Y_gX4","Y = XW ⇒ dY = dX·W + X·dW. With G = ∂L/∂Y, dL = tr(Gᵀ dY) = tr(Gᵀ dX W) + tr(Gᵀ X dW) = tr((GWᵀ)ᵀ dX) + tr((XᵀG)ᵀ dW).\nRead off: ∂L/∂X = G·Wᵀ and ∂L/∂W = Xᵀ·G.\nShapes: X (B×D), W (D×H), G (B×H) ⇒ GWᵀ is B×D and XᵀG is D×H; the shapes alone almost force the answer."],
    ["q8SA3rM6ckI","sum: y = Σx ⇒ dx = dy broadcast to x's shape.\nmean over N: dx = dy/N everywhere.\nReLU: dx = dy ⊙ [x > 0].\nSoftmax-CE over a batch: logits Z (B×V), p = softmax(Z), L = −(1/B)·Σ_b log p[b, y_b] ⇒ dZ = (p − onehot(y))/B.\nOne row: L = −z_y + log Σ_j e^{z_j} ⇒ ∂L/∂z_k = p_k − [k = y]."],
    ["","For each checked entry: (f(x + h·e_i) − f(x − h·e_i))/(2h) with h ≈ 1e−5 in float64. Compare with the analytic gradient by relative error |a − n|/max(|a|, |n|, 1e−8); expect below 1e−6. For big tensors check a few random entries.\nUsual causes of failure: float32 (use float64), a kink such as ReLU exactly at 0, or a missing 1/B."],
  ],
  "7": [
    ["","Mark it with the kit: run `pytest -m review1` in the math kit. Under 8/10: redo the weak week's problems and its Fix videos before moving on."],
    ["","Nothing to write: the Flashcards page schedules them. Re-study every card you marked Again tonight."],
    ["q8SA3rM6ckI","∂CE/∂z = softmax(z) − onehot(y).\nL = −log p_y = −z_y + log Σ_j e^{z_j}. ∂/∂z_k of log Σ_j e^{z_j} is e^{z_k}/Σ_j e^{z_j} = p_k, and ∂(−z_y)/∂z_k = −[k = y]. So ∂L/∂z_k = p_k − [k = y]; for a batch mean, divide by B."],
  ],
  "8": [
    ["q0AkK8aYbLY","H(p, q) = −Σ p log q = −Σ p log p + Σ p log(p/q) = H(p) + KL(p‖q).\nExample in bits, p = (½, ½), q = (¾, ¼): H(p) = 1; H(p, q) = −½log₂¾ − ½log₂¼ = 0.2075 + 1 = 1.2075; KL = 0.2075.\nKL ≥ 0, so the cross-entropy never goes below the entropy: training can only reduce the KL part."],
    ["P6sfmUTpUmc","Uniform over 27 characters: loss = −ln(1/27) = ln 27 ≈ 3.296 nats.\nA counting bigram model reaches about 2.45 on the names data, so it removes about 0.85 nats of uncertainty per character. A network's loss at initialization should be close to 3.30; much higher means the initial logits are too confident."],
    ["GlYgs6v2YfU","Perplexity = e^{2.0} ≈ 7.39: as uncertain as a fair choice among about 7.4 tokens.\nBits per token = 2.0/ln 2 ≈ 2.885. Bits per character = bits per token ÷ characters per token; at about 4 characters per token that is ≈ 0.72."],
  ],
  "9": [
    ["PFDu9oVAE-g","det(A − λI) = (2 − λ)² − 1 = 0 ⇒ λ = 3 or λ = 1.\nλ = 3: v = (1, 1)/√2. λ = 1: v = (1, −1)/√2.\nThe matrix stretches the (1, 1) direction by 3 and leaves (1, −1) unchanged; every other vector is turned toward (1, 1). The eigenvectors are orthogonal because A is symmetric."],
    ["Nx0lRBaXoz4","Take A = [[3,0],[4,5]]. AᵀA = [[25,20],[20,25]] with eigenvalues 45 and 5 ⇒ σ₁ = 3√5 ≈ 6.71, σ₂ = √5 ≈ 2.24.\nV's columns: v₁ = (1, 1)/√2, v₂ = (1, −1)/√2. U's columns: u_i = Av_i/σ_i ⇒ u₁ = (1, 3)/√10, u₂ = (3, −1)/√10 (signs may flip).\nPicture: Vᵀ rotates so v₁, v₂ lie on the axes, Σ stretches them by σ₁ and σ₂, U rotates onto u₁, u₂. The unit circle becomes an ellipse with semi-axes σ₁, σ₂. Check with `np.linalg.svd(A)`."],
    ["k095NdrHxY4","x ← Cx/‖Cx‖ from a random start. Each step multiplies the component along eigenvector v_i by λ_i, so the others shrink like (λ_i/λ₁)^k and x → ±v₁. The Rayleigh quotient xᵀCx → λ₁.\nStop when ‖x_new − x‖ < 1e−8 (fix the sign first). Compare with `np.linalg.eigh(C)[1][:, -1]` up to sign. Convergence is slow when λ₂ ≈ λ₁."],
  ],
  "10": [
    ["AeRwohPuUHQ","∇f = Ax ⇒ x_{k+1} = (I − lr·A)x_k. In A's eigenbasis each component is multiplied by (1 − lr·λ_i) per step; it converges iff |1 − lr·λ_i| < 1 for all i ⇔ 0 < lr < 2/λ_max.\nThe slowest component shrinks by max_i |1 − lr·λ_i|. The best fixed step lr = 2/(λ_max + λ_min) gives the rate (κ − 1)/(κ + 1) with κ = λ_max/λ_min, so the number of iterations grows like κ."],
    ["wrEcHhoJxjM","Expected: GD's iteration count grows like κ; tuned heavy-ball momentum grows like √κ (rate (√κ − 1)/(√κ + 1)). At κ = 100: hundreds of GD steps vs tens with momentum.\nSet-up: A = diag(1, κ). GD: lr = 2/(1 + κ). Momentum: lr = 4/(√λ_max + √λ_min)², β = ((√κ − 1)/(√κ + 1))². Plot iterations to reach 1e−6 against κ on log-log axes: slopes ≈ 1 and ≈ ½."],
    ["","θ ← θ − lr·D⁻¹m̂ with D = diag(√v̂ + ε). The preconditioner D⁻¹ is diagonal: each parameter's step is divided by the RMS of its own recent gradients.\nIt is a per-coordinate rescaling (roughly the inverse square root of the diagonal of the empirical Fisher), so it fixes badly scaled coordinates but not ill-conditioning along rotated (off-diagonal) directions."],
  ],
  "11": [
    ["zeJD6dqJ5lo","Draw 10,000 samples of size n from any distribution with std σ (say exponential, σ = 1), take each sample's mean, and plot the histogram: roughly normal, centered on μ, with std ≈ σ/√n. Quadrupling n halves the spread. This is the CLT, and why error bars shrink like 1/√n."],
    ["TqOeMYtOc1w","p̂ = 0.87. Standard error = √(0.87·0.13/1000) ≈ 0.0106.\n95% CI = 0.87 ± 1.96·0.0106 = 0.87 ± 0.021 ⇒ [0.849, 0.891].\nSo two classifiers at 0.87 and 0.88 on 1,000 examples can't be told apart."],
    ["","Example: TP = 40, FP = 10, FN = 20, TN = 30.\nPrecision = 40/50 = 0.80. Recall = 40/60 ≈ 0.667. F1 = 2PR/(P + R) = 2·0.8·0.667/1.467 ≈ 0.727.\nAUC needs scores: it is the fraction of (positive, negative) pairs where the positive scores higher (ties count ½). Positives {0.9, 0.6}, negatives {0.7, 0.2}: 3 of 4 pairs won ⇒ AUC = 0.75."],
  ],
  "12": [
    ["hwDRfkPSXng","Input x of length n, kernel w of length k, 'valid' output of length n − k + 1: y_i = Σ_j w_j·x_{i+j}.\nAs a matrix, row i of T holds w₀ … w_{k−1} starting at column i, zeros elsewhere. n = 4, k = 2: T = [[w₀,w₁,0,0],[0,w₀,w₁,0],[0,0,w₀,w₁]].\nT is Toeplitz (constant along each diagonal). The repeated values are weight sharing; the zeros are locality. (Deep learning's 'convolution' is cross-correlation; flip w for the textbook convolution.)"],
    ["","Conv layer: C_in×H×W input, C_out kernels of C_in×k×k, output H_out×W_out. FLOPs ≈ 2·C_out·H_out·W_out·C_in·k² (one multiply and one add each).\nim2col: unfold the input into a (C_in·k²)×(H_out·W_out) matrix; the weights are C_out×(C_in·k²); the matmul costs 2·C_out·(C_in·k²)·(H_out·W_out): the same number.\nExample: C_in = 3, C_out = 64, k = 3, 32×32 output ⇒ 2·64·27·1024 ≈ 3.5 MFLOPs. The price of im2col is memory: each input value is copied up to k² times."],
    ["","Shift the input by s and every patch shifts by s. The same weights are applied at every position, so the output is the old output shifted by s: conv(shift(x)) = shift(conv(x)). That is translation equivariance.\nStrides and pooling break it partly; global pooling at the end turns it into (approximate) invariance."],
  ],
  "13": [
    ["","Mark it with the kit: `pytest -m review2` in the math kit. Under 8/10: redo the weak week's problems first."],
    ["","Kaiming: y = Σ_{i=1..n} w_i x_i with independent zero-mean w ⇒ Var(y) = n·Var(w)·E[x²]. After a ReLU, E[x²] = ½·Var(pre-activation). Keeping the variance constant needs n·Var(w)·½ = 1 ⇒ Var(w) = 2/n_in.\nGD stability: on a quadratic, x ← (I − lr·A)x converges iff |1 − lr·λ| < 1 for every eigenvalue ⇒ lr < 2/λ_max."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "14": [
    ["IujCYxtpszU","q·k = Σ_{i=1..d} q_i·k_i. Each term: E[q_i k_i] = E[q_i]·E[k_i] = 0 and Var(q_i k_i) = E[q_i²]·E[k_i²] = 1.\nThe d terms are independent, so the variances add: Var(q·k) = d. Dividing by √d divides the variance by d: Var(q·k/√d) = 1 for any head size."],
    ["","Draw q, k ~ N(0, I_d) for T = 64 keys; compute softmax(qKᵀ) and softmax(qKᵀ/√d) and record the largest weight; average over 1,000 trials for d = 16 … 1024.\nUnscaled, the max weight goes toward 1 as d grows (scores have std √d, so the softmax turns one-hot and its gradients vanish). Scaled, it stays flat (around 0.1 for 64 keys)."],
    ["IujCYxtpszU","Bilinearity: Cov(Σ_i a_i X_i, Σ_j b_j Y_j) = Σ_i Σ_j a_i b_j Cov(X_i, Y_j).\nSpecial case: Var(X + Y) = Var X + Var Y + 2Cov(X, Y).\nExample: Var X = Var Y = 1, Cov = 0.5 ⇒ Var(X + Y) = 3, Var(X − Y) = 1, Cov(X + Y, X − Y) = Var X − Var Y = 0."],
  ],
  "15": [
    ["","R(θ) = [[cos θ, −sin θ],[sin θ, cos θ]]. R(θ₁)ᵀ = R(−θ₁) and rotations compose by adding angles, so R(θ₁)ᵀR(θ₂) = R(θ₂ − θ₁).\nRoPE rotates each 2-D pair of q at position m by mθ and of k at position n by nθ: score = (R(mθ)q)ᵀ(R(nθ)k) = qᵀR(mθ)ᵀR(nθ)k = qᵀR((n − m)θ)k. It depends only on the offset n − m."],
    ["yQymE3_gq80","Write the point (x, y) as z = x + iy. Euler: e^{iθ} = cos θ + i sin θ.\nz·e^{iθ} = (x cos θ − y sin θ) + i(x sin θ + y cos θ): exactly R(θ)(x, y). So a 2-D rotation is multiplication by e^{iθ}, and e^{iθ₁}e^{iθ₂} = e^{i(θ₁+θ₂)} is composition. RoPE code views each pair as a complex number and multiplies by e^{imθ}."],
    ["uNsCkP9mgRk","q₁ = a₁/‖a₁‖. For each later column: v_j = a_j − Σ_{i<j}(q_iᵀa_j)q_i, then q_j = v_j/‖v_j‖.\nR is upper triangular with r_ij = q_iᵀa_j and r_jj = ‖v_j‖. Check QᵀQ = I and QR = A. Modified Gram–Schmidt (subtract each projection from the running vector) is the numerically safer version."],
  ],
  "16": [
    ["3d6DsjIBzJ4","L(w + δ) ≈ L(w) + ∇L(w)ᵀδ + O(‖δ‖²). Put δ = −η∇L: L(w − η∇L) ≈ L(w) − η‖∇L‖² + O(η²).\nFor small enough η > 0 the negative first-order term wins, so the loss decreases (unless ∇L = 0). The O(η²) curvature term is why too large a step can increase it."],
    ["","In float32, machine epsilon ≈ 1.19e−7. For x = 1e−8, 1 + x rounds to exactly 1, so log(1 + x) returns 0: 100% relative error. `np.log1p(np.float32(1e-8))` evaluates x − x²/2 + … directly and returns 1e−8.\nSame idea everywhere: expm1, log-sum-exp, and working with log-probabilities instead of probabilities."],
    ["gtG62xaelPE","Taylor: f(x ± h) = f ± hf' + h²f''/2 ± h³f'''/6 + ….\nForward: (f(x + h) − f(x))/h = f' + hf''/2 + … ⇒ error O(h).\nCentral: (f(x + h) − f(x − h))/(2h) = f' + h²f'''/6 + … (the even terms cancel) ⇒ error O(h²).\nOn a log-log plot of error against h the slopes are 1 and 2, until round-off (about ε/h) takes over for tiny h."],
  ],
  "17": [
    ["5F6roh4pmJU","Dual numbers a + bε with ε² = 0 ⇒ f(a + ε) = f(a) + f'(a)ε.\nClass with (val, der): (a, a') + (b, b') = (a + b, a' + b'); (a, a')·(b, b') = (ab, a'b + ab'); sin(a, a') = (sin a, cos a·a'); exp likewise.\nSeed x = Dual(x₀, 1) and read f(x).der. Example f(x) = x²·sin x at x = 1: 2 sin 1 + cos 1 ≈ 2.2232."],
    ["","s = softmax(z) has Jacobian J = diag(s) − ssᵀ (symmetric). VJP with upstream g = ∂L/∂s: ∂L/∂z = Jᵀg = s ⊙ g − s·(sᵀg) = s ⊙ (g − g·s).\nO(n) work and memory instead of an n×n matrix. Code: `dz = s * (g - (g * s).sum(-1, keepdims=True))`."],
    ["","Each op's backward needs values from the forward pass (the matmul input X for dW = XᵀG, the ReLU mask, the softmax output), so they are stored.\nRough rule (Korthikanti et al.): about 34·B·T·d bytes per layer in 16-bit, plus 5·B·H·T² for the attention matrices without FlashAttention. B = 8, T = 1024, d = 768, H = 12, 12 layers: 34·8·1024·768·12 ≈ 2.6 GB, plus 5·8·12·1024²·12 ≈ 6 GB for attention. Activation checkpointing trades this memory for recomputation."],
  ],
  "18": [
    ["q8SA3rM6ckI","y = γ ⊙ x̂ + β, x̂ = (x − μ)/σ, with μ = mean(x), σ = √(var(x) + ε) over the N features of each row. Upstream g = ∂L/∂y.\n∂L/∂γ = Σ_rows g ⊙ x̂; ∂L/∂β = Σ_rows g.\nWith ĝ = g ⊙ γ: ∂L/∂x = (1/σ)·(ĝ − mean(ĝ) − x̂·mean(ĝ ⊙ x̂)), the means taken over the row's features. The two subtracted terms come from μ and σ depending on x. Karpathy's BatchNorm derivation is the same algebra over the batch axis instead of the feature axis."],
    ["zy8ChVd_oTM","Forward: S = QKᵀ/√d, P = softmax(S) by rows, O = PV. Given dO:\ndV = Pᵀ·dO; dP = dO·Vᵀ; dS = P ⊙ (dP − rowsum(dP ⊙ P)) (the softmax VJP for each row); dQ = dS·K/√d; dK = dSᵀ·Q/√d.\nMasked positions have P = 0, so they get no gradient. FlashAttention uses rowsum(dP ⊙ P) = rowsum(dO ⊙ O) so it never has to store P."],
    ["","Smoothed target q = (1 − ε)·onehot(y) + ε/K. L = −Σ_k q_k log p_k with p = softmax(z).\nBecause Σ_k q_k = 1: ∂L/∂z_k = p_k − q_k. So the gradient is p − (1 − ε)·onehot(y) − ε/K: the model is never pushed to give the label probability 1, which keeps the logits bounded."],
  ],
  "19": [
    ["","Mark it with the kit: `pytest -m review3` in the math kit."],
    ["","√d: Var(q·k) = Σ_i Var(q_i k_i) = d for independent unit-variance entries, so divide by √d to get variance 1.\nRoPE: (R_m q)ᵀ(R_n k) = qᵀR_mᵀR_n k = qᵀR_{n−m}k, a function of n − m only."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "20": [
    ["NcPUI7aPFhA","x = (3, −4, 0): ‖x‖₁ = 7, ‖x‖₂ = 5, ‖x‖∞ = 4.\nA = [[3,0],[4,5]]: ‖A‖_F = √(9 + 16 + 25) = √50 ≈ 7.07. Spectral norm = largest singular value = √45 ≈ 6.71 (AᵀA has eigenvalues 45 and 5).\nAlways ‖A‖₂ ≤ ‖A‖_F ≤ √rank·‖A‖₂."],
    ["NcPUI7aPFhA","‖A‖₂ is defined as max over x ≠ 0 of ‖Ax‖/‖x‖, so ‖Ax‖ ≤ ‖A‖₂‖x‖ for every x, with equality along the top right-singular vector.\nThrough L layers, ‖x_L‖ ≤ Π_l ‖W_l‖₂·‖x₀‖ (ReLU never increases a norm). Spectral norms above 1 let activations grow exponentially with depth; below 1 they shrink. Hence careful init, normalization and residual scaling."],
    ["Z_5uLqcwDgM","κ(A) = ‖A‖·‖A⁻¹‖ = σ_max/σ_min. If b is perturbed by δb, the solution moves by ‖δx‖/‖x‖ ≤ κ(A)·‖δb‖/‖b‖.\nWith κ = 10⁶ and float32 data (relative error ~1e−7), the answer can be ~10% off. Example: A = [[1,1],[1,1.0001]] has κ ≈ 4·10⁴."],
  ],
  "21": [
    ["Xz0x-8-cgaQ","Fit with `scipy.optimize.curve_fit` on log-space residuals log L − log(a·N^(−α) + c), or for a fixed c fit the line log(L − c) = log a − α·log N.\nBootstrap: resample the (N, L) points with replacement 1,000 times, refit each, and take the 2.5th and 97.5th percentiles of α. Data made with a = 10, α = 0.3, c = 1.5 and 2% noise should give α ≈ 0.30 ± 0.02. The interval widens a lot when c is free and N spans under two decades."],
    ["ZUU57Q3CFOU","Normal equations: solve (XᵀX)w = Xᵀy (e.g. with a Cholesky factorization). QR: X = QR ⇒ Rw = Qᵀy, solved by back-substitution.\nSame answer on well-conditioned data. But κ(XᵀX) = κ(X)², so on an ill-conditioned X (e.g. a degree-10 polynomial basis) the normal equations lose about twice as many digits. Compare both with `np.linalg.lstsq`."],
    ["","The losses span orders of magnitude. On a linear scale the small-N points (big losses) dominate the squared error and the large-N tail, where the power law matters, is ignored.\nThe noise is roughly multiplicative, so log residuals have about equal variance across N, which is what least squares assumes. A power law is a straight line on log-log axes, so fitting there weights every decade equally."],
  ],
  "22": [
    ["OprNqnHsVIA","ḡ = (1/B)·Σ_{i=1..B} g_i with independent g_i of variance σ².\nVar(ḡ) = (1/B²)·Σ Var(g_i) = (1/B²)·B·σ² = σ²/B. The noise std falls like 1/√B: 4× the batch halves it."],
    ["k3AiUhwHQ28","Fix w and compute the full-data gradient g∗. Sample many minibatches of size B and compute the average of ‖g_B − g∗‖². Plot it against B on log-log axes: slope ≈ −1 (variance ∝ 1/B), flattening as B nears N when sampling without replacement (the factor (N − B)/(N − 1))."],
    ["","Scaling lr with B keeps the update noise similar while noise dominates. Past the critical batch size the gradient is already accurate and the step is limited by curvature: lr must stay below about 2/λ_max however large B is. From there, doubling B no longer halves the steps needed. Large learning rates are also unstable early in training, hence warmup."],
  ],
  "23": [
    ["nvXRJIBOREc","Newton: x ← x − f'(x)/f''(x) in 1-D, x ← x − H⁻¹∇f in n-D. On a quadratic it reaches the minimum in one step; GD needs about κ steps.\nf(x) = x⁴ − 3x² + x from x = 2: Newton converges in about 5 iterations (quadratic convergence: the correct digits double each step); GD with lr = 0.01 needs about 100. Newton can head to a maximum or saddle where f'' < 0."],
    ["","Hv = ∇²f·v = d/dε ∇f(x + εv) at ε = 0: the directional derivative of the gradient. So an HVP is a JVP of the gradient: `jax.jvp(jax.grad(f), (x,), (v,))[1]`.\nPyTorch: `g = torch.autograd.grad(f(x), x, create_graph=True)[0]`, then `Hv = torch.autograd.grad(g @ v, x)[0]`."],
    ["","1B parameters ⇒ the Hessian has 10¹⁸ entries, 2,000 PB in fp16: impossible to store, let alone invert. An HVP costs about 2–3 gradients (forward-over-reverse) and O(n) memory, so you can still run power iteration for λ_max, Lanczos for the spectrum, or conjugate gradient for Newton steps."],
  ],
  "24": [
    ["","H = −Σ p_i log₂ p_i. Uniform over 8 experts: log₂ 8 = 3 bits (the maximum). Everything to one expert: 0 bits.\np = (0.5, 0.25, 0.125, 0.125, 0, 0, 0, 0): H = 0.5 + 0.5 + 0.375 + 0.375 = 1.75 bits.\nThe Switch load-balancing loss N·Σ f_i·P_i is smallest when the load is uniform, so it pushes routing toward maximum entropy."],
    ["GlYgs6v2YfU","An ideal code built from q gives symbol x a length of −log₂ q(x) bits (arithmetic coding gets within 2 bits of that for a whole message).\nIf the data come from p, the expected length is E_p[−log q(x)] = −Σ p log q = H(p, q) = H(p) + KL(p‖q). A better model (smaller KL) gives a shorter code: modeling is compression."],
    ["GlYgs6v2YfU","Bits per byte = (loss in nats per token / ln 2) × (tokens / bytes).\nExample: loss 3.0 nats/token, 1M tokens covering 4.2M bytes of UTF-8 text ⇒ 3.0/0.693 = 4.33 bits/token ÷ 4.2 bytes/token ≈ 1.03 bits per byte. BPB compares models with different tokenizers."],
  ],
  "25": [
    ["","Mark it with the kit: `pytest -m review4` in the math kit."],
    ["msHyYioAyNE","7B parameters, weights only: fp32 (4 bytes) → 28 GB; bf16 (2) → 14 GB; int8 → 7 GB; int4 → 3.5 GB.\nTraining with Adam in mixed precision: bf16 weights 2 + bf16 grads 2 + fp32 master weights 4 + Adam m and v 4 + 4 = 16 bytes per parameter → 112 GB, before activations.\nInference also needs the KV cache: 2 (K and V) × layers × d × bytes per token. 32 layers, d = 4096, bf16 (no GQA): 0.5 MB per token ⇒ 2 GB for 4,096 tokens."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "26": [
    ["8AJPs3gvNlY","Example P = [[0.5,0.5,0],[0.25,0.5,0.25],[0,0.5,0.5]] (rows sum to 1). Solve πP = π with Σπ = 1:\nπ₁ = 0.5π₁ + 0.25π₂ ⇒ π₂ = 2π₁; π₃ = 0.25π₂ + 0.5π₃ ⇒ π₃ = 0.5π₂ = π₁. So π ∝ (1, 2, 1) ⇒ π = (0.25, 0.5, 0.25).\nPower iteration: start from any distribution and repeat π ← πP; it converges to the same vector because the chain is irreducible and aperiodic. π is the left eigenvector of P with eigenvalue 1."],
    ["lfHX2hHRMVQ","Bellman expectation equation: V = R + γPV ⇒ (I − γP)V = R ⇒ V = (I − γP)⁻¹R.\nExample: rewards R = (1, 0), from either state the policy moves to each state with probability 0.5, γ = 0.9. I − 0.9P = [[0.55, −0.45],[−0.45, 0.55]], determinant 0.1, so V = 10·[[0.55, 0.45],[0.45, 0.55]]·(1, 0) = (5.5, 4.5).\nCheck: V₁ = 1 + 0.9·(0.5·5.5 + 0.5·4.5) = 1 + 0.9·5 = 5.5."],
    ["GKoKNYaBvM0","∇_θ E_{x~p_θ}[f(x)] = ∇_θ ∫ p_θ(x) f(x) dx = ∫ ∇_θ p_θ(x) f(x) dx = ∫ p_θ(x) ∇_θ log p_θ(x) f(x) dx = E_{x~p_θ}[f(x) ∇_θ log p_θ(x)], using ∇p = p·∇log p. f does not need to be differentiable.\nFor a trajectory: log p_θ(τ) = log p(s₀) + Σ_t [log π_θ(a_t|s_t) + log p(s_{t+1}|s_t, a_t)]. The dynamics terms don't depend on θ, so ∇ log p_θ(τ) = Σ_t ∇ log π_θ(a_t|s_t): that is REINFORCE."],
  ],
  "27": [
    ["C3p2wI4RAi8","E_p[f] = ∫ f p dx = ∫ f (p/q) q dx = E_q[f·w] with w = p/q (q must be > 0 wherever f·p ≠ 0).\nEstimator: (1/n)·Σ f(x_i) w(x_i) with x_i ~ q. It is unbiased. Variance = (1/n)·(E_q[f²w²] − μ²) = (1/n)·(E_p[f²·p/q] − μ²).\nThe variance explodes where q is much smaller than p and f is large; the ideal q ∝ |f|·p. PPO's ratio π_θ/π_old is exactly this weight."],
    ["NlzExbeFNPs","TD error δ_t = r_t + γV(s_{t+1}) − V(s_t). The k-step advantage Â⁽ᵏ⁾_t = Σ_{l=0..k−1} γ^l δ_{t+l} (the V terms telescope).\nGAE averages them with weights (1 − λ)λ^{k−1}: Â_t = Σ_{l≥0} (γλ)^l δ_{t+l}.\nλ = 0: Â_t = δ_t (one-step TD: low variance, biased if V is wrong). λ = 1: Â_t = Σ_l γ^l r_{t+l} − V(s_t) (Monte Carlo return minus a baseline: unbiased, high variance).\nCompute it backward in time: Â_t = δ_t + γλ·Â_{t+1}."],
    ["KjWF8VIMGiY","TRPO: maximize E_t[(π_θ(a_t|s_t)/π_old(a_t|s_t))·Â_t] subject to E_t[KL(π_old(·|s_t) ‖ π_θ(·|s_t))] ≤ δ, solved with a natural-gradient step (conjugate gradient) and a line search.\nPPO drops the constraint: L = E_t[min(r_t Â_t, clip(r_t, 1 − ε, 1 + ε) Â_t)] with r_t = π_θ/π_old. Once the ratio leaves [1 − ε, 1 + ε] in the direction that would raise the objective, the gradient is zero, so nothing pushes the policy far from π_old: a first-order, per-sample stand-in for the trust region."],
  ],
  "28": [
    ["Y4f7K9XF04k","A = UΣVᵀ ⇒ A_k = Σ_{i≤k} σ_i u_i v_iᵀ. Eckart–Young: ‖A − A_k‖_F = √(Σ_{i>k} σ_i²) and ‖A − A_k‖₂ = σ_{k+1}, the smallest possible for any rank-k matrix.\nPlot the relative error √(Σ_{i>k} σ_i²)/‖A‖_F against k: it falls fast when the singular values decay fast (images, fine-tuning updates) and slowly for a random matrix."],
    ["PXWYUTMt-AU","Full fine-tuning of a d×d matrix: d² parameters. LoRA ΔW = BA with B: d×r and A: r×d ⇒ 2dr parameters.\nd = 4096, r = 8: 16,777,216 vs 65,536, a 256× reduction (the ratio is d/2r). The optimizer state shrinks by the same factor."],
    ["PXWYUTMt-AU","With B = 0, ΔW = BA = 0, so training starts exactly from the pretrained model.\nA is random, not zero, so that B's gradient ∂L/∂B = (∂L/∂ΔW)·Aᵀ is non-zero; if both started at zero neither would ever move. ΔW is also scaled by α/r so the learning rate needs less retuning across ranks."],
  ],
  "29": [
    ["Q7rl8ovBWwQ","Maximize Σ_y p(y) r(y) − β Σ_y p(y) log(p(y)/q(y)) subject to Σ_y p(y) = 1.\nLagrangian: Σ p r − β Σ p log(p/q) + λ(Σ p − 1). Setting ∂/∂p(y) = r(y) − β(log(p(y)/q(y)) + 1) + λ = 0 ⇒ log(p/q) = r/β + const.\nSo p∗(y) = q(y)·exp(r(y)/β)/Z with Z = Σ_y q(y) exp(r(y)/β). With q = π_ref this is the KL-regularized RLHF optimum π∗ ∝ π_ref·exp(r/β)."],
    ["Q7rl8ovBWwQ","Invert the optimum: r(x, y) = β log(π∗(y|x)/π_ref(y|x)) + β log Z(x).\nBradley–Terry: P(y_w ≻ y_l) = σ(r(x, y_w) − r(x, y_l)); the β log Z(x) terms cancel in the difference.\nMaximum likelihood on preference pairs gives the DPO loss: L = −E[log σ(β(log π_θ(y_w|x)/π_ref(y_w|x) − log π_θ(y_l|x)/π_ref(y_l|x)))]. No reward model and no sampling during training."],
    ["6oZT72-nnyI","Example: maximize f = xy subject to x + y = 10. L = xy − λ(x + y − 10). ∂L/∂x = y − λ = 0, ∂L/∂y = x − λ = 0 ⇒ x = y = λ = 5, f∗ = 25.\nλ is how fast the optimum grows if the constraint loosens: with x + y = c, f∗ = c²/4 and df∗/dc = c/2 = 5 = λ. Geometrically, at the optimum ∇f is parallel to ∇g: f's level curve is tangent to the constraint."],
  ],
  "30": [
    ["UtXK_EQ3Pow","−KL(p‖q) = Σ p log(q/p) ≤ log Σ p·(q/p) = log Σ_{supp p} q ≤ log 1 = 0, by Jensen's inequality (log is concave, so E[log X] ≤ log E[X]).\nSo KL(p‖q) ≥ 0, with equality iff q/p is constant on p's support, i.e. p = q."],
    ["tXE23653JrU","Target p = ½N(−3, 1) + ½N(3, 1).\nForward KL(p‖q) (maximum likelihood on samples of p) is minimized by matching moments: q = N(0, 1 + 9) = N(0, 10). Mass-covering: it sits between the modes, where p has almost no mass.\nReverse KL(q‖p) (fit with samples from q, as in VI) is mode-seeking: q ≈ N(3, 1) or N(−3, 1), depending on where you start. Plot both fits on top of p."],
    ["tXE23653JrU","Let r = q(x)/p(x) with x ~ p (the sampling policy), estimating KL(p‖q).\nk1 = −log r: unbiased, high variance, can be negative.\nk2 = ½(log r)²: biased, low variance, always ≥ 0; it matches KL to second order when p ≈ q.\nk3 = (r − 1) − log r: unbiased (E_p[r − 1] = 0), always ≥ 0 and low variance. GRPO's per-token KL penalty uses it.\nSo k1 and k3 are unbiased, and k3 is usually the best choice."],
  ],
  "31": [
    ["","Mark it with the kit: `pytest -m review5` in the math kit."],
    ["","REINFORCE: ∇J = E[Σ_t ∇ log π(a_t|s_t)·(G_t − b(s_t))].\nGAE: Â_t = Σ_l (γλ)^l δ_{t+l} with δ_t = r_t + γV(s_{t+1}) − V(s_t).\nDPO: from π∗ ∝ π_ref·exp(r/β), r = β log(π/π_ref) + β log Z; under Bradley–Terry Z cancels, giving L = −log σ(β[log π(y_w)/π_ref(y_w) − log π(y_l)/π_ref(y_l)]).\nThe full steps are in the worked answers of weeks 26, 27 and 29."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "32": [
    ["gjBvCiRt8QA","Var(X) = E[X²] − (E X)². Tower rule: E[X²] = E[E[X²|Y]] = E[Var(X|Y) + (E[X|Y])²], and (E X)² = (E[E[X|Y]])².\nSubtract: Var(X) = E[Var(X|Y)] + E[(E[X|Y])²] − (E[E[X|Y]])² = E[Var(X|Y)] + Var(E[X|Y]).\nRead it as: total variance = average within-group variance + variance between the group means."],
    ["","E[∇log π(a)·b] = b·E[∇log π(a)] = 0 only if b does not depend on a. The group mean includes the sample's own reward, so it is slightly correlated with it.\nBut r_i − mean = ((G − 1)/G)·(r_i − mean of the other G − 1 rewards), and the leave-one-out baseline is exactly unbiased. So the plain group mean gives an unbiased gradient scaled by (G − 1)/G.\nSimulation: Bernoulli rewards (p = 0.3), G = 8, a softmax policy; compare the variance of r·∇log π and (r − b)·∇log π over many groups: the baseline cuts it clearly."],
    ["","GRPO's advantage is (r_i − mean)/std over the group. Dividing by the std weights each prompt by 1/std: prompts where almost all samples agree (too easy or too hard, small std) get blown-up advantages. The objective is then no longer the expected reward but a reweighted one that over-emphasizes those prompts.\nDr. GRPO (Liu et al. 2025) also removes the 1/|o| length normalization, which favored longer wrong answers. Without both, the gradient is the plain policy gradient up to a constant."],
  ],
  "33": [
    ["fDcjhAKuhqQ","Enumeration: you pick door 1. The car is behind 1, 2 or 3 with probability ⅓ each. Staying wins only in the first case (⅓); switching wins in the other two (⅔).\nBayes: the host opens door 3. P(opens 3 | car 1) = ½, P(opens 3 | car 2) = 1, P(opens 3 | car 3) = 0 ⇒ P(car 2 | opens 3) = (1·⅓)/(½·⅓ + 1·⅓) = ⅔.\nSimulation: 10⁵ games; switching wins ≈ 0.667."],
    ["PNrqCdslGi4","States: 0 (no progress) and 1 (last flip was H). E₀ = 1 + ½E₁ + ½E₀ and E₁ = 1 + ½·0 + ½E₀.\nSubstitute: E₀ = 1 + ½(1 + ½E₀) + ½E₀ = 1.5 + 0.75E₀ ⇒ E₀ = 6 flips."],
    ["LZ5Wergp_PA","P(no shared birthday among n people) = Π_{k=0..n−1} (1 − k/365). It first drops below 0.5 at n = 23: P(shared) ≈ 0.507.\nQuick approximation: 1 − exp(−n(n − 1)/730) = 0.5 ⇒ n(n − 1) ≈ 730·ln 2 ≈ 506 ⇒ n ≈ 23."],
  ],
  "34": [
    ["","Generate n samples per problem; c are correct. pass@k = 1 − P(all k drawn samples are wrong). Drawing k of the n without replacement, P(all from the n − c wrong ones) = C(n − c, k)/C(n, k).\nSo the estimate is 1 − C(n − c, k)/C(n, k), averaged over problems. It is unbiased because every k-subset is equally likely. The plug-in 1 − (1 − c/n)^k is biased low (Jensen).\nCompute it stably as 1 − Π_{i=n−c+1..n} (1 − k/i) (the Codex paper's code), not with huge binomials."],
    ["2LR5JYbhyjg","Rewards R₁ … R_n i.i.d. with CDF F. Best-of-n takes the maximum: P(max ≤ x) = F(x)ⁿ, density n·F(x)^{n−1}·f(x), so E[max] = ∫ x·n F(x)^{n−1} f(x) dx (the top order statistic).\nUniform(0, 1): E[max] = n/(n + 1). Standard normal: E[max] grows only like √(2 ln n), so best-of-n gains shrink fast. Against a proxy reward, pushing n up eventually lowers the true reward (Gao et al. 2022)."],
    ["","Independent samples with success probability p: pass@k = 1 − (1 − p)^k. p = 0.1: k = 1 → 0.10, k = 10 → 0.65, k = 100 → 0.99997.\nPlot on a log-k axis for p ∈ {0.01, 0.1, 0.5}: S-curves that shift left as p grows. Real benchmarks mix easy and hard problems, so the averaged curve rises more slowly than this formula."],
  ],
  "35": [
    ["Xz0x-8-cgaQ","Items i = 1 … n with correctness a_i, b_i ∈ {0, 1} for models A and B. Resample the n item indices with replacement (the same indices for both models, so the pairing is kept), compute mean(a) − mean(b), repeat 10,000 times, and take the 2.5th and 97.5th percentiles.\nPairing removes per-item difficulty, so this interval is much narrower than bootstrapping the two models separately."],
    ["VX_M3tIyiYk","Paired test, two-sided α = 0.05, power 0.8: n ≈ (1.96 + 0.84)²·σ_d²/δ² = 7.85·σ_d²/δ².\nThe per-item difference d = a − b is −1, 0 or 1; if the models disagree on 15% of items, σ_d² ≈ 0.15. For δ = 0.02: n ≈ 7.85·0.15/0.0004 ≈ 2,950 items.\nUnpaired at accuracy ≈ 0.7: variance ≈ 2·0.21 = 0.42 ⇒ n ≈ 8,200 items. The disagreement rate drives the answer."],
    ["xML6pCgPv2c","Holm: sort the 10 p-values; compare the i-th smallest with 0.05/(10 − i + 1) = 0.005, 0.0056, 0.00625, … and stop at the first failure. Everything before it is significant (family-wise error ≤ 5%).\nBenjamini–Hochberg: find the largest i with p_(i) ≤ (i/10)·0.05 = 0.005, 0.01, 0.015, …; reject all up to it (false discovery rate ≤ 5%, more power).\nExample p = (0.001, 0.008, 0.012, 0.03, 0.2, …): Holm rejects only the first (0.008 > 0.0056); BH rejects the first three (0.012 ≤ 0.015, 0.03 > 0.02)."],
  ],
  "36": [
    ["","Mark it with the kit: `pytest -m review6` in the math kit."],
    ["","Time yourself, then check each against the worked answers of weeks 14, 22, 32, 33 and 34. Any puzzle over 6 minutes goes on tomorrow's redo list."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "37": [
    ["FX4C-JpTFgY","Split A (m×k) into blocks A_ip and B (k×n) into B_pj with the same split of the inner dimension. Entry (r, c) of AB is a sum over the whole inner index = the sum over inner blocks p of the partial sums inside each block.\nSo block (i, j) of C = Σ_p A_ip·B_pj: the scalar formula with blocks in place of numbers (keep the order; blocks don't commute). Check in NumPy with 2×2 blocks."],
    ["","Naive (no reuse): each of the N² outputs reads a row and a column ⇒ 2N³ reads.\nTiled, b×b tiles held in fast memory: each output tile needs N/b pairs of input tiles of b² values ⇒ 2Nb reads per output tile; there are (N/b)² output tiles ⇒ 2N³/b reads.\nTiling cuts HBM traffic by a factor of b."],
    ["","Each tile step loads 2b² values and does 2b³ FLOPs ⇒ arithmetic intensity = b/bytes-per-value FLOPs per byte (b/2 in fp16). It grows linearly with b, moving the kernel from memory-bound toward compute-bound (the ridge point is about 300 FLOPs/byte on an H100).\nBut the A, B and C tiles must fit in shared memory and registers (about 228 KB per SM): in fp16, b = 128 needs 3·128²·2 = 96 KB. Larger tiles lower occupancy or spill to memory."],
  ],
  "38": [
    ["CX1WtsdMFh8","For one row x: m = max x, ℓ = Σ e^{x_i − m}, p_i = e^{x_i − m}/ℓ. Process blocks keeping (m, ℓ).\nA new block has max m_b and sum ℓ_b = Σ e^{x_i − m_b}. Set m_new = max(m, m_b) and ℓ_new = e^{m − m_new}·ℓ + e^{m_b − m_new}·ℓ_b.\nMultiplying by e^{m − m_new} turns each old term e^{x_i − m} into e^{x_i − m_new}, so ℓ_new = Σ_{all seen} e^{x_i − m_new} exactly. By induction over blocks you get the exact m and ℓ of the whole row."],
    ["zy8ChVd_oTM","Keep the unnormalized output O = Σ_i e^{x_i − m}·v_i. For a new block with scores x_b and values V_b: m_new = max(m, max x_b), P_b = exp(x_b − m_new), O ← e^{m − m_new}·O + P_b·V_b, ℓ ← e^{m − m_new}·ℓ + rowsum(P_b).\nEvery past term is rescaled to the new max exactly as in ℓ, so after the last block O/ℓ = Σ_i softmax(x)_i·v_i: the exact attention output, not an approximation. For a block of rows the rescale is the diagonal matrix diag(e^{m_old − m_new})."],
    ["zy8ChVd_oTM","Standard attention writes and reads the N×N score and probability matrices: Θ(N² + Nd) HBM accesses per head.\nFlashAttention streams Q, K, V tiles through on-chip SRAM of size M and never stores S or P: Θ(N²d²/M) accesses. With d = 64–128 and M ≈ 100 KB, d²/M is well below 1, so traffic falls a lot, and memory drops from O(N²) to O(N).\nThe FLOPs are the same (a little more, with recomputation in the backward pass); the speedup comes from memory traffic."],
  ],
  "39": [
    ["Tci---bVs60","When the signal spans many grid steps, the rounding error e = x − round(x) is uniform on [−Δ/2, Δ/2]. E[e] = 0 and Var(e) = ∫_{−Δ/2}^{Δ/2} e²·(1/Δ) de = (1/Δ)·(2/3)·(Δ/2)³ = Δ²/12."],
    ["","absmax int8: Δ = max|w|/127. For a row of 4,096 Gaussian weights with std σ, max|w| ≈ σ√(2 ln 4096) ≈ 4.1σ ⇒ Δ ≈ 0.032σ.\nNoise variance Δ²/12 ≈ 8.6e−5·σ² ⇒ SNR = σ²/(Δ²/12) ≈ 11,600 ≈ 40.7 dB. Simulation should land close.\nEach extra bit adds about 6 dB. Outliers inflate max|w| and cut the SNR, which is why per-channel or per-group scales help."],
    ["S-8yr_RibJ4","Draft distribution q, target p. Propose x ~ q; accept with probability min(1, p(x)/q(x)); on rejection, sample from the residual r(x) = max(0, p(x) − q(x))/Z with Z = Σ_y max(0, p(y) − q(y)).\nP(output x) = q(x)·min(1, p(x)/q(x)) + P(reject)·r(x) = min(q(x), p(x)) + (1 − Σ_y min(q(y), p(y)))·r(x).\nSince 1 − Σ min(p, q) = Σ max(0, p − q) = Z, the second term is max(0, p(x) − q(x)). And min(q, p) + max(0, p − q) = p(x). So the output is distributed exactly as p."],
  ],
  "40": [
    ["fYjiS2ogcoE","L = λW = 200 requests/s × 1.5 s = 300 requests in flight on average.\nThat is the concurrency the system must hold (batch slots, KV-cache memory). With 4 GPUs serving 64 sequences each (256 slots) you are over capacity and queues build."],
    ["","Memory-bound decode: each step reads all the weights once plus every sequence's KV cache. Step time t ≈ (P·bytes + b·KV bytes per sequence)/HBM bandwidth; throughput = b/t tokens/s.\nExample: 7B in bf16 (14 GB) on 3.35 TB/s ⇒ t ≈ 4.2 ms for small b ⇒ about 240 tokens/s at b = 1 and about 7,600 at b = 32, until the KV reads or the FLOPs take over. Batching is almost free until then."],
    ["TlHUxvCo3Sg","M/M/1 with arrival rate λ, service rate μ, utilization ρ = λ/μ: mean time in the system W = 1/(μ − λ) = (1/μ)/(1 − ρ).\nAt ρ = 0.5 latency is 2× the service time, at 0.9 it is 10×, at 0.99 it is 100×. Random bursts arrive faster than the little spare capacity can drain them, so the queue grows without bound as ρ → 1. Serving systems target about 60–80% utilization for this reason."],
  ],
  "41": [
    ["9-Jl0dxWQs8","For independent random unit vectors in d dimensions, the cosine has mean 0 and variance 1/d (roughly N(0, 1/d)). At d = 512, std ≈ 0.044, so almost all pairs are within ±0.15 of orthogonal.\nCode: `x = rng.normal(size=(n, d)); x /= np.linalg.norm(x, axis=1, keepdims=True)`, then the off-diagonal of x @ x.T. You can fit exponentially many (in d) nearly orthogonal directions, which is what makes superposition possible."],
    ["q6PEzLX1ek4","JL: k = O(log n/ε²) dimensions keep all pairwise distances within 1 ± ε; one explicit bound is k ≥ 4 ln n/(ε²/2 − ε³/3).\nn = 10⁶ points, ε = 0.1: 4·13.8/(0.005 − 0.00033) ≈ 11,800 dimensions, whatever the original d. A random Gaussian matrix scaled by 1/√k does it."],
    ["","logits_ℓ = W_U·LN_final(h_ℓ), where h_ℓ is the residual stream after layer ℓ and W_U the unembedding (V×d). Reading an intermediate layer this way shows which tokens it already 'predicts'.\nPlot the rank of the final answer token by layer: it usually climbs through the middle layers. The tuned lens learns a small affine map per layer for a more faithful read-out."],
  ],
  "42": [
    ["Xj3GHfcGDIs","prox(v) = argmin_x ½(x − v)² + λ|x|. For x > 0: x − v + λ = 0 ⇒ x = v − λ (valid when v > λ). For x < 0: x = v + λ (when v < −λ). Otherwise the subgradient condition 0 ∈ (x − v) + λ·∂|x| at x = 0 needs |v| ≤ λ ⇒ x = 0.\nTogether: x∗ = sign(v)·max(|v| − λ, 0), soft-thresholding. ISTA is a gradient step followed by this prox."],
    ["","The L1 penalty λΣ|z_i| pulls every active latent toward zero (the prox subtracts λ), so active features are systematically shrunk and the rest of the SAE has to compensate (feature shrinkage).\nTopK keeps the k largest pre-activations as they are and zeros the rest: sparsity comes from a hard constraint with no magnitude penalty, so active latents are not shrunk. JumpReLU does the same with a learned threshold."],
    ["","Each SAE in the sweep (different λ or k) is one point: x = mean L0 (active latents per token), y = reconstruction error (normalized MSE, or better the increase in the LM's loss when the SAE output replaces the activation).\nPlot all points and connect the Pareto frontier; down and left is better. Compare TopK and L1 at equal L0, not at equal λ."],
  ],
  "43": [
    ["","Mark it with the kit: `pytest -m review7` in the math kit."],
    ["CX1WtsdMFh8","Running max m and sum ℓ per row; for each new block: m_new = max(m, block max), ℓ ← e^{m − m_new}·ℓ + Σ e^{x − m_new}, O ← e^{m − m_new}·O + P·V; at the end O/ℓ. Full steps: week 38's worked answers."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "44": [
    ["VX_M3tIyiYk","Two configs, n seeds each, seed std σ: the difference of means has std σ√(2/n). To detect a difference d (two-sided 5%, 80% power): n ≈ 2·(1.96 + 0.84)²·σ²/d² = 15.7·σ²/d².\nd = σ needs about 16 seeds per arm; d = 2σ about 4; d = σ/2 about 63. If the effect is not bigger than the seed noise, 3 seeds cannot show it."],
    ["","Write it before running, for example: 'Claim: method B lowers validation loss at 1B tokens vs A. Metric: final val loss, mean of the last 3 evals. Seeds: 5 per arm (0–4). Test: Welch's t-test, two-sided, α = 0.05, plus a bootstrap 95% CI of the difference. The effect size is reported whatever the result. Only crashed runs are excluded, decided before seeing metrics.'\nCommit it to the repo so the timestamp proves it came first."],
    ["2-ecXltt2vI","Welch: t = (x̄₁ − x̄₂)/√(s₁²/n₁ + s₂²/n₂), with Welch–Satterthwaite degrees of freedom (about 4–8 with 5 seeds each).\nBootstrap: resample seeds within each arm, recompute the mean difference 10,000 times, take the percentiles.\nWith 5 seeds both are centered alike, but the percentile bootstrap is too narrow (5 points can't show the tails) while Welch uses heavy t-tails. At n = 5 prefer Welch's interval; use the bootstrap when n is larger or the metric isn't a mean."],
  ],
  "45": [
    ["xML6pCgPv2c","Sort the m p-values; compare the i-th smallest with α/(m − i + 1) and stop at the first failure.\nExample m = 4, p = (0.003, 0.02, 0.04, 0.3): 0.003 ≤ 0.0125 ✓, then 0.02 > 0.0167 ✗ ⇒ only the first ablation is significant at a family-wise 5%. Holm always rejects at least as many as Bonferroni (which compares every p with 0.0125)."],
    ["","One row per ablation: claim → change → expected effect → metric. Example: 'The KL term prevents reward hacking' → set β = 0, everything else fixed → hack rate rises and held-out accuracy falls → hack rate on 200 inspected samples and held-out accuracy, 3 seeds.\nIf an ablation could not change your belief about a claim, cut it. Change one thing at a time."],
    ["","Report the difference with its 95% CI, e.g. '+2.1 points [0.8, 3.4], 5 seeds', or a standardized effect (Cohen's d = difference / pooled std).\nA p-value only says whether zero is excluded; the interval says how big the effect plausibly is and whether it matters. A tiny effect can be 'significant' with enough items, and a big one can miss significance with 3 seeds."],
  ],
  "46": [
    ["WP-FkUaOcOM","One row per symbol: symbol, meaning, shape or type. For example: π_θ the policy (the LM) with parameters θ; π_ref the frozen reference; x a prompt; y₁ … y_G the G sampled completions; r(x, y) ∈ {0, 1} the verifier reward; Â_i = (r_i − mean)/std the group advantage; β the KL weight.\nThen the objective in one displayed equation, e.g. J(θ) = E_x E_{y~π_θ}[r(x, y)] − β·KL(π_θ‖π_ref), with every symbol defined before it is used. Use the same names for the code's variables."],
    ["","Pick the result a reviewer would question (why your estimator is unbiased, your kernel's FLOP count) and write it as numbered steps, each with its reason ('by linearity', 'by Jensen'). Define every symbol, state the assumptions first, and end with a sanity check (a limit case or a number). The worked answers of weeks 27, 29, 32 and 38 are the format."],
    ["","For each equation, point to the line of code that implements it and check: sums and means match (over tokens or over sequences), signs (loss vs objective), constants (β, ε, normalization) and shapes. Then push one tiny numeric example through both the formula (by hand or in NumPy) and the code and compare. These mismatches are the most common reviewer catch."],
  ],
  "47": [
    ["MAGBUh77bNg","Jensen: log p(x) = log ∫ p(x, z) dz = log E_q[p(x, z)/q(z)] ≥ E_q[log p(x, z) − log q(z)], because log is concave.\nExact identity: log p(x) = E_q[log p(x)] = E_q[log(p(x, z)/p(z|x))] = E_q[log(p(x, z)/q(z))] + E_q[log(q(z)/p(z|x))] = ELBO + KL(q(z)‖p(z|x)).\nKL ≥ 0, so the ELBO is a lower bound, tight exactly when q is the true posterior; the gap is that KL."],
    ["","Per dimension: KL(N(μ₁, σ₁²)‖N(μ₂, σ₂²)) = log(σ₂/σ₁) + (σ₁² + (μ₁ − μ₂)²)/(2σ₂²) − ½. For diagonal Gaussians, sum over dimensions.\nVAE case q = N(μ, σ²), p = N(0, 1): KL = ½·Σ_j (μ_j² + σ_j² − log σ_j² − 1). Check: μ = 0, σ = 1 gives 0."],
    ["iwEzwTTalbg","With z = μ + σ·ε, ε ~ N(0, I): ∇_{μ,σ} E_q[f(z)] = E_ε[∇_z f(z)·∂z/∂(μ, σ)]. The gradient uses f's slope.\nREINFORCE uses E_q[f(z)·∇ log q(z)]: it only sees f's values, multiplied by a noisy score, so its variance is far higher.\nExample f(z) = z², q = N(μ, 1), gradient in μ: pathwise 2(μ + ε) has variance 4; the score-function estimate z²(z − μ) has variance μ⁴ + 14μ² + 15 (15 at μ = 0, 87 at μ = 2)."],
  ],
  "48": [
    ["RNAZA7iytNQ","Distortion D = −E_q[log p(x|z)] (reconstruction cost); rate R = KL(q(z|x)‖p(z)) (nats the code carries about x). At β = 1, ELBO = −(D + R); β-VAE minimizes D + βR.\nAs β → ∞ the rate is driven to 0: q(z|x) → p(z) for every x, z carries no information, and every reconstruction becomes the average image. Small β: high rate, sharp reconstructions, a less regular latent space."],
    ["","A strong autoregressive decoder (PixelCNN, an LSTM language model) can model x well without z. The ELBO's cheapest move is then q(z|x) = p(z): the KL term costs nothing and z is ignored. That is posterior collapse.\nFixes: KL annealing (β from 0 up to 1), free bits (don't penalize the first λ nats of KL per dimension), word dropout or a weaker decoder, δ-VAE, or feeding z to every decoder step."],
    ["C3p2wI4RAi8","p(x) = E_{z~q(z|x)}[p(x, z)/q(z|x)]. With K samples: log p(x) ≈ logsumexp_k(log p(x, z_k) − log q(z_k|x)) − log K.\nBy Jensen the expected estimate is ≤ log p(x), but it tightens as K grows: that is the IWAE bound (K = 1 is the ELBO). Report test log-likelihoods with K in the thousands."],
  ],
  "49": [
    ["TJzu36kqwkE","N image embeddings u_i and text embeddings v_i, L2-normalized, temperature τ. Logits s_ij = u_i·v_j/τ.\nImage→text: L_I = −(1/N)·Σ_i log(e^{s_ii}/Σ_j e^{s_ij}). Text→image: L_T = −(1/N)·Σ_j log(e^{s_jj}/Σ_i e^{s_ij}).\nL = (L_I + L_T)/2: two cross-entropies over the N×N similarity matrix with the targets on the diagonal."],
    ["","InfoNCE with one positive and N − 1 negatives is an N-way classification loss L = −E[log(f(x, y⁺)/Σ_j f(x, y_j))]. The optimal critic is f ∝ p(y|x)/p(y); plugging it in gives L ≥ log N − I(X; Y) (van den Oord et al. 2018).\nSo I(X; Y) ≥ log N − L for any critic: lowering the loss raises the bound, and the bound can never exceed log N (bigger batches allow bigger estimates). A random critic gets L ≈ log N."],
    ["","Logits are cosine/τ with cosine ∈ [−1, 1]. Small τ sharpens the softmax: the loss concentrates on the hardest negatives and predictions can become confident. Large τ flattens it and treats all negatives alike. With no temperature, logits within [−1, 1] could never be confident.\nCLIP learns log(1/τ), starting at τ = 0.07, with the scale clipped at 100 for stability."],
  ],
  "50": [
    ["GxkR4EcrRVI","Step: x_t = √α_t·x_{t−1} + √(1 − α_t)·ε_t. Suppose x_{t−1} = √ᾱ_{t−1}·x₀ + √(1 − ᾱ_{t−1})·ε̄.\nThen x_t = √(α_t ᾱ_{t−1})·x₀ + √(α_t(1 − ᾱ_{t−1}))·ε̄ + √(1 − α_t)·ε_t. The two noises are independent Gaussians, so their variances add: α_t − α_t ᾱ_{t−1} + 1 − α_t = 1 − ᾱ_t.\nSo q(x_t|x₀) = N(√ᾱ_t·x₀, (1 − ᾱ_t)I) with ᾱ_t = Π_{s≤t} α_s."],
    ["HoKDTa5jHvg","Bayes: q(x_{t−1}|x_t, x₀) ∝ q(x_t|x_{t−1})·q(x_{t−1}|x₀), both Gaussian in x_{t−1}. Collect the quadratic and linear terms in the exponent and complete the square (β_t = 1 − α_t):\nprecision α_t/β_t + 1/(1 − ᾱ_{t−1}) ⇒ variance β̃_t = β_t(1 − ᾱ_{t−1})/(1 − ᾱ_t);\nmean μ̃_t = (√ᾱ_{t−1}·β_t/(1 − ᾱ_t))·x₀ + (√α_t·(1 − ᾱ_{t−1})/(1 − ᾱ_t))·x_t."],
    ["HoKDTa5jHvg","x₀ = (x_t − √(1 − ᾱ_t)·ε)/√ᾱ_t, so predicting ε is predicting x₀ through a fixed invertible map: ‖x₀ − x̂₀‖² = ((1 − ᾱ_t)/ᾱ_t)·‖ε − ε̂‖².\nThe optimum (a conditional expectation) is the same; only the weight on each timestep changes, by (1 − ᾱ_t)/ᾱ_t = 1/SNR_t. DDPM's simple ε-loss is the ELBO with that per-step weight dropped, which works better in practice."],
  ],
  "51": [
    ["i7LjDvsLWCg","1-D: z = f(x) monotone. P(X ≤ x) = P(Z ≤ f(x)) (f increasing) ⇒ p_X(x) = p_Z(f(x))·|f'(x)|.\nn-D: a small box dx maps to a parallelepiped of volume |det ∂f/∂x|·dx and probability mass is conserved: p_X(x) = p_Z(f(x))·|det J_f(x)|.\nLog-likelihood: log p_X(x) = log p_Z(f(x)) + log|det J_f(x)|; for a stack of layers the log-dets add."],
    ["qMoGcRhVrF8","Split x = (x_a, x_b): y_a = x_a, y_b = x_b ⊙ exp(s(x_a)) + t(x_a).\nJacobian ∂y/∂x = [[I, 0], [∂y_b/∂x_a, diag(exp(s(x_a)))]]: y_a does not depend on x_b, so the top-right block is 0 and the matrix is block lower-triangular. log|det| = Σ_j s_j(x_a).\ns and t can be any networks and are never inverted: x_b = (y_b − t(y_a)) ⊙ exp(−s(y_a))."],
    ["","A general n×n determinant (via LU) costs O(n³) per example: for n = 3072 (a CIFAR image) about 3·10¹⁰ FLOPs, at every step. A triangular one is the product of the diagonal, O(n).\nThat is why flow layers are built with triangular (coupling, autoregressive) or otherwise structured Jacobians (Glow's 1×1 convolution uses an LU-parameterized c×c matrix)."],
  ],
  "52": [
    ["","Check each against the worked answers: the ELBO (week 47, problem 1), the DDPM forward marginal (week 50, problem 1), InfoNCE (week 49, problems 1–2), the flow log-likelihood (week 51, problem 1). Anything that took over 15 minutes goes on the redo list."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "53": [
    ["3Zv-gokhLu8","For fixed G, V(D) = ∫ [p_data(x) log D(x) + p_g(x) log(1 − D(x))] dx. Maximize pointwise: a·log y + b·log(1 − y) has derivative a/y − b/(1 − y) = 0 at y = a/(a + b).\nSo D∗(x) = p_data(x)/(p_data(x) + p_g(x))."],
    ["3Zv-gokhLu8","Plug in D∗: C(G) = E_data[log(p_data/(p_data + p_g))] + E_g[log(p_g/(p_data + p_g))].\nWith m = (p_data + p_g)/2, add and subtract log 2 in each term: C(G) = KL(p_data‖m) + KL(p_g‖m) − log 4 = 2·JS(p_data‖p_g) − log 4.\nThe minimum, −log 4, is reached exactly when p_g = p_data."],
    ["FVcnuayhU-k","Minimax generator loss log(1 − D(G(z))): early on D rejects fakes easily, D(G(z)) ≈ 0, where this loss is flat. With logit a, ∂/∂a log(1 − σ(a)) = −σ(a) → 0: almost no gradient.\nThe non-saturating loss −log D(G(z)) has the same fixed point, but ∂/∂a[−log σ(a)] = −(1 − σ(a)) → −1: the gradient is largest exactly when the generator is worst."],
  ],
  "54": [
    ["0OsqNvrsAIY","p(x) = e^{−E(x)}/Z with Z = ∫ e^{−E} not depending on x. log p(x) = −E(x) − log Z ⇒ ∇_x log p(x) = −∇_x E(x): Z disappears.\nSo a score model or an EBM can be trained (by score matching) and sampled (with Langevin) without ever computing Z."],
    ["0OsqNvrsAIY","Fisher divergence: ½E_p‖s_θ(x) − ∇log p(x)‖² = E_p[½‖s_θ‖² − s_θ·∇log p] + const.\nCross term: E_p[s_θ·∇log p] = ∫ s_θ·∇p dx = −∫ (∇·s_θ)·p dx (integration by parts, assuming p·s_θ → 0 at infinity).\nSo J(θ) = E_p[½‖s_θ(x)‖² + tr(∇_x s_θ(x))] + const, with no ∇log p needed (Hyvärinen 2005). The Jacobian trace costs n backward passes, which denoising and sliced score matching avoid."],
    ["0OsqNvrsAIY","x̃ = x + σε ⇒ q(x̃|x) = N(x, σ²I) and ∇_x̃ log q(x̃|x) = −(x̃ − x)/σ² = −ε/σ.\nVincent (2011): E‖s_θ(x̃) − ∇log q_σ(x̃)‖² = E‖s_θ(x̃) − ∇log q(x̃|x)‖² + const, so the regression target is −ε/σ. In ε-prediction form s_θ(x̃) = −ε̂/σ. As σ → 0 the learned score approaches the data score."],
  ],
  "55": [
    ["VsllsC2JMGY","From week 50, q(x_t|x₀) = N(√ᾱ_t·x₀, (1 − ᾱ_t)I), so ∇_{x_t} log q(x_t|x₀) = −(x_t − √ᾱ_t·x₀)/(1 − ᾱ_t) = −ε/√(1 − ᾱ_t), since x_t − √ᾱ_t·x₀ = √(1 − ᾱ_t)·ε.\nDenoising score matching: the best s(x_t, t) is E[∇log q(x_t|x₀) | x_t] = −E[ε|x_t]/√(1 − ᾱ_t). The ε-network estimates E[ε|x_t], so s(x_t, t) = −ε_θ(x_t, t)/√(1 − ᾱ_t)."],
    ["JyblttMM9-c","Straight path from noise x₀ ~ N(0, I) to data x₁: x_t = (1 − t)·x₀ + t·x₁, with velocity dx_t/dt = x₁ − x₀.\nConditional flow matching regresses on it: L = E_{t, x₀, x₁}‖v_θ(x_t, t) − (x₁ − x₀)‖². The minimizer v∗(x, t) = E[x₁ − x₀ | x_t = x] is the marginal velocity field whose ODE carries N(0, I) to the data (Lipman et al. 2022)."],
    ["7cMzfkWFWhI","Sampling solves dx/dt = v_θ(x, t) from t = 0 to 1 with no added noise. Straight conditional paths make the learned flow fairly straight, so a few Euler steps already track it, and any ODE solver (Heun, adaptive Runge–Kutta) works, with error falling smoothly as steps increase.\nAncestral DDPM sampling injects fresh noise each step and needs many steps. Reflow straightens the paths further, toward one-step sampling."],
  ],
  "56": [
    ["GM7coty_Xqg","Form: p(x|η) = h(x)·exp(ηᵀT(x) − A(η)).\nBernoulli: p^x(1 − p)^{1−x} = exp(x·log(p/(1 − p)) + log(1 − p)) ⇒ η = logit p, T(x) = x, A(η) = log(1 + e^η).\nGaussian: exp((μ/σ²)x − x²/(2σ²) − μ²/(2σ²) − log σ − ½log 2π) ⇒ η = (μ/σ², −1/(2σ²)), T(x) = (x, x²).\nPoisson: λ^x e^{−λ}/x! = (1/x!)·exp(x log λ − λ) ⇒ η = log λ, T(x) = x, A = e^η.\nSufficient statistics for n samples: Σx (Bernoulli, Poisson), (Σx, Σx²) (Gaussian). In general A'(η) = E[T(x)]."],
    ["aOhk9mFrHdU","Prior Beta(a, b); 7 heads in 10 flips ⇒ posterior Beta(a + 7, b + 3).\nUniform prior Beta(1, 1): Beta(8, 4), posterior mean 8/12 ≈ 0.667 (the MLE 0.7 pulled toward ½), mode 0.7.\nPrior Beta(2, 2): Beta(9, 5), mean 9/14 ≈ 0.643."],
    ["Z6HGJMUakmc","Prior w ~ N(0, α⁻¹I), likelihood y ~ N(Φw, β⁻¹I). Log posterior = −(β/2)‖y − Φw‖² − (α/2)‖w‖² + const = −½wᵀ(αI + βΦᵀΦ)w + β·wᵀΦᵀy + const.\nComplete the square: posterior N(m_N, S_N) with S_N = (αI + βΦᵀΦ)⁻¹ and m_N = β·S_N·Φᵀy. The mean is ridge regression with λ = α/β.\nPredictive at x∗: mean m_Nᵀφ(x∗), variance 1/β + φ(x∗)ᵀS_Nφ(x∗)."],
  ],
  "57": [
    ["_XjzfdJ7Vtg","[f; f∗] ~ N(0, [[K, K∗],[K∗ᵀ, K∗∗]]) and y = f + noise ⇒ cov(y) = K + σ²I.\nGaussian conditioning: f∗ | y ~ N(K∗ᵀ(K + σ²I)⁻¹y, K∗∗ − K∗ᵀ(K + σ²I)⁻¹K∗).\nIn code: L = cholesky(K + σ²I); α = L⁻ᵀ(L⁻¹y); mean = K∗ᵀα; v = L⁻¹K∗; variance = diag(K∗∗) − Σ v² (column-wise)."],
    ["xsP-S7yKaRA","K is a covariance matrix: for any vector a, aᵀKa = Var(Σ_i a_i f(x_i)) ≥ 0, so K must be PSD.\nThe RBF kernel exp(−‖x − x'‖²/(2ℓ²)) is PSD for any set of points (Bochner: its Fourier transform is a positive Gaussian).\nNumerically `np.linalg.eigvalsh(K).min()` is ≥ about −1e−10; tiny negatives are round-off, which is why you add 1e−6·I before the Cholesky."],
    ["dQ-01lgD-QI","y ~ N(0, K_y) with K_y = K + σ²I ⇒ log p(y|X, θ) = −½yᵀK_y⁻¹y − ½log|K_y| − (n/2)·log 2π.\nThe first term rewards fitting the data; the second penalizes complexity (a flexible kernel spreads its probability over many possible datasets, so |K_y| is large). Maximizing balances them: Occam's razor with no validation set.\nGradient: ½·tr((ααᵀ − K_y⁻¹)·∂K_y/∂θ) with α = K_y⁻¹y."],
  ],
  "58": [
    ["yCv2N7wGDCw","Propose x' ~ q(x'|x), accept with A = min(1, π(x')q(x|x')/(π(x)q(x'|x))). For x' ≠ x the transition density is T(x→x') = q(x'|x)·A(x→x').\nThen π(x)T(x→x') = min(π(x)q(x'|x), π(x')q(x|x')), which is symmetric in x and x', so π(x)T(x→x') = π(x')T(x'→x): detailed balance.\nSumming over x: Σ_x π(x)T(x→x') = π(x'), so π is stationary."],
    ["","ESS = N/(1 + 2·Σ_{k≥1} ρ_k), with ρ_k the lag-k autocorrelation (truncate the sum when ρ_k first goes negative or under about 0.05).\nExample ρ_k = 0.9^k: Σ = 0.9/0.1 = 9 ⇒ ESS = N/19, so 10,000 draws are worth about 526 independent ones. Slowly decaying autocorrelation means a small ESS."],
    ["a-wydhEuAm0","HMC follows Hamiltonian dynamics with H(x, p) = −log π(x) + ½‖p‖², which needs ∇log π: the momentum carries the sample far along a level set in one proposal, which a random walk cannot.\nLeapfrog (half step in p, full step in x, half step in p) is time-reversible and volume-preserving (symplectic), so the proposal is valid for Metropolis with no Jacobian term. It nearly conserves H, so the accept probability min(1, e^{−ΔH}) stays high even for long trajectories."],
  ],
  "59": [
    ["viuTZ_Q5uQg","ELBO(q) = E_q[log p(x, z)] − E_q[log q]. With q = Π_j q_j and all factors but q_j fixed: ELBO = E_{q_j}[E_{−j}[log p(x, z)]] − E_{q_j}[log q_j] + const = −KL(q_j‖q̃_j) + const, where q̃_j ∝ exp(E_{−j}[log p(x, z)]).\nThe KL is zero at q_j∗ ∝ exp(E_{−j}[log p(x, z)]). Cycling through j never lowers the ELBO (coordinate ascent)."],
    ["","Target N(0, Σ) with Σ = [[1, ρ],[ρ, 1]] and precision Λ = Σ⁻¹. The reverse-KL mean-field fit is q_j = N(m_j, 1/Λ_jj) with Λ_jj = 1/(1 − ρ²).\nSo q's variance is 1 − ρ², below the true marginal variance 1. At ρ = 0.9: 0.19 vs 1 (std 0.44 vs 1). Reverse KL heavily penalizes q putting mass where p is small, so q stays inside the ellipse: overconfident."],
    ["cQ0qEURE3-s","Prior w ~ N(0, I), q(w) = N(μ, diag(σ²)), w = μ + σ ⊙ ε, labels y ∈ {−1, +1}. ELBO = E_ε[Σ_i log σ(y_i·x_iᵀw)] − KL(q‖p).\nWith ∇_w ℓ = Σ_i (1 − σ(y_i x_iᵀw))·y_i x_i: ∇_μ ELBO = E_ε[∇_w ℓ] − μ and ∇_σ ELBO = E_ε[∇_w ℓ ⊙ ε] − (σ − 1/σ).\nEstimate the expectations with a few ε samples and optimize log σ so σ stays positive."],
  ],
  "60": [
    ["","Check against the worked answers: GP prediction (week 57, problem 1), the MH acceptance rule and detailed balance (week 58, problem 1), the CAVI update (week 59, problem 1)."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "61": [
    ["YivJ9KDjn-o","Suppose the learned policy errs with probability ≤ ε on states from the expert's distribution. After one mistake it may leave that distribution and, in the worst case, keep erring for the rest of the episode.\nP(no mistake by step t) ≥ (1 − ε)^t, so the state distributions differ by at most Σ|p_θ(s_t) − p∗(s_t)| ≤ 2εt. Summing costs over t = 1 … T: E[Σ c_t] ≤ Σ_t (ε + 2εt) = O(εT²). Errors compound quadratically in the horizon."],
    ["","DAgger runs the learned policy, asks the expert to label the states it actually visits, and retrains on all the data collected so far. The training distribution then matches the policy's own states, so the per-step error ε holds where you are and does not compound: total cost O(εT) (plus a no-regret term). The price is expert labels on the policy's own states."],
    ["jds0Wh9jTvE","J(θ) = E_{τ~p_θ(τ)}[Σ_t r(s_t, a_t)] with p_θ(τ) = p(s₁)·Π_{t=1..T} π_θ(a_t|s_t)·p(s_{t+1}|s_t, a_t).\nThe policy appears in every π_θ factor; the initial state and the dynamics don't depend on θ. Its log is a sum, which is why the policy gradient (week 26) only needs ∇log π_θ."],
  ],
  "62": [
    ["9bOurz4aCbA","(BV)(s) = max_a [r(s, a) + γΣ_{s'} P(s'|s, a)V(s')]. Use |max_a f(a) − max_a g(a)| ≤ max_a |f(a) − g(a)|:\n|(BV)(s) − (BV')(s)| ≤ max_a γΣ_{s'} P(s'|s, a)·|V(s') − V'(s')| ≤ γ‖V − V'‖_∞.\nTake the max over s: ‖BV − BV'‖_∞ ≤ γ‖V − V'‖_∞. By Banach's fixed-point theorem, value iteration converges to the unique V∗."],
    ["9bOurz4aCbA","Fitted value iteration applies V ← ΠBV, where Π projects onto the function class (least squares: an L2 projection). B contracts in ‖·‖_∞ and Π contracts in ‖·‖₂, but their composition is a contraction in neither, so ΠB can diverge (Tsitsiklis & Van Roy's off-policy counterexamples). Target networks, replay and clipping are what make it usually work."],
    ["","Noisy estimates Q̂(a) = Q(a) + ε_a: E[max_a Q̂(a)] ≥ max_a E[Q̂(a)] = max_a Q(a) (max is convex; Jensen). All true Q = 0 with ε ~ N(0, 1) over 10 actions ⇒ E[max] ≈ 1.54: biased upward.\nDQN's target r + γ·max_a Q_target(s', a) uses the same noisy numbers to pick and to evaluate the action. Double DQN picks with the online network and evaluates with the target network: r + γ·Q_target(s', argmax_a Q_online(s', a)). The two errors are less correlated, so the bias shrinks."],
  ],
  "63": [
    ["QWnpF0FaKL4","Look at KL(π_θ‖π_{θ+Δθ}) as a function of Δθ: it is 0 at Δθ = 0, and so is its gradient (KL is minimized there). So the first non-zero term is second order: KL ≈ ½ΔθᵀFΔθ.\nThe Hessian at Δθ = 0 is the Fisher information F = E[∇log π·∇log πᵀ], because E[∇²log π] = −E[∇log π·∇log πᵀ]."],
    ["QWnpF0FaKL4","Maximize gᵀΔθ subject to ½ΔθᵀFΔθ ≤ δ. Lagrangian gᵀΔθ − λ(½ΔθᵀFΔθ − δ) ⇒ g = λFΔθ ⇒ Δθ ∝ F⁻¹g.\nThe constraint sets the length: Δθ = √(2δ/(gᵀF⁻¹g))·F⁻¹g. That is the natural gradient, unchanged by how the policy is parameterized. TRPO computes F⁻¹g with conjugate gradient using Fisher-vector products."],
    ["gqTE8-tH3Iw","Dynamics x_{t+1} = Ax_t + Bu_t, cost Σ(x_tᵀQx_t + u_tᵀRu_t). The value is quadratic: V_{t+1}(x) = xᵀP_{t+1}x.\nAt step t minimize over u: xᵀQx + uᵀRu + (Ax + Bu)ᵀP_{t+1}(Ax + Bu). Gradient in u = 0 ⇒ u = −(R + BᵀP_{t+1}B)⁻¹BᵀP_{t+1}A·x = −K_t·x.\nSubstituting back: P_t = Q + AᵀP_{t+1}A − AᵀP_{t+1}B(R + BᵀP_{t+1}B)⁻¹BᵀP_{t+1}A, the Riccati recursion, run backward from the final cost."],
  ],
  "64": [
    ["sGuiWX07sKw","Hoeffding for an arm with rewards in [0, 1] pulled n times: P(μ > μ̂ + u) ≤ e^{−2nu²}. Let the failure probability shrink with time, e^{−2nu²} = t^{−4} ⇒ u = √(2 ln t/n).\nSo with high probability μ ≤ μ̂ + √(2 ln t/n), and UCB1 pulls the arm with the largest upper bound. Rarely pulled arms get big bonuses (optimism under uncertainty); regret grows like O(log t)."],
    ["NV4oSWe1H9o","The target max_a' Q(s', a') picks the action with the highest estimate. For actions the dataset never took, Q is untrained and nothing corrects it, and the max selects exactly the over-estimated ones.\nOnline, the agent would try those actions and fix the error. Offline it can't, so the errors propagate through bootstrapping and the greedy policy picks out-of-distribution actions that look great and are bad."],
    ["","CQL adds α·(E_{s~D}[log Σ_a exp Q(s, a)] − E_{(s,a)~D}[Q(s, a)]) to the TD loss. The first term, a soft maximum over all actions, pushes Q down where the policy would like to go, especially unseen actions; the second pushes Q up on the dataset's actions.\nThe learned Q lower-bounds the policy's true value, so the greedy policy stays near the data. Larger α means more conservative."],
  ],
  "65": [
    ["1NgU3EKHlpY","Max-ent objective E[Σ_t r + α·H(π(·|s_t))]. Soft Q: Q(s, a) = r + γE[V(s')], with V(s) = max_π E_{a~π}[Q(s, a) − α log π(a|s)].\nThat maximization (problem 2) gives π ∝ exp(Q/α) and V(s) = α·log Σ_a exp(Q(s, a)/α): a soft maximum that tends to max_a Q as α → 0."],
    ["PAvT1Ypvmm4","Maximize Σ_a π(a)Q(a) − α·Σ_a π(a) log π(a) subject to Σ_a π(a) = 1. Stationarity of the Lagrangian: Q(a) − α(log π(a) + 1) + λ = 0 ⇒ π(a) ∝ exp(Q(a)/α).\nNormalized: π(a|s) = exp((Q(s, a) − V(s))/α) with V = α·log Σ_a exp(Q/α), matching problem 1."],
    ["","Week 29: maximize E_π[r] − β·KL(π‖π_ref) ⇒ π ∝ π_ref·exp(r/β). Max-ent RL is the case π_ref = uniform: −KL(π‖uniform) = H(π) − log|A|, so maximizing E[r] + α·H(π) gives π ∝ exp(Q/α) with β = α.\nRLHF is entropy-regularized RL toward the reference model instead of toward uniform."],
  ],
  "66": [
    ["","Check against the worked answers: the Bellman contraction (week 62, problem 1), the UCB bonus (week 64, problem 1), the soft Bellman backup (week 65, problem 1)."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "67": [
    ["MEG35RDD7RA","For a fixed h and N i.i.d. samples: P(|E_in(h) − E_out(h)| > ε) ≤ 2e^{−2ε²N}.\nε = 0.05, N = 1000: 2e^{−5} ≈ 0.013. So for one hypothesis chosen before seeing the data, the in-sample error is within 5 points of the out-of-sample error with probability ≥ 98.7%."],
    ["MEG35RDD7RA","Learning picks g from M hypotheses using the data, so the bound must hold for all of them at once: P(any |E_in − E_out| > ε) ≤ Σ_m P(…) ≤ 2Me^{−2ε²N}.\nFor infinite M (any real-valued parameter, such as a perceptron's) this is useless. The fix: many hypotheses agree on N points, so replace M by the growth function m_H(N), the number of distinct dichotomies, polynomial in N when the VC dimension is finite (VC bound: 4m_H(2N)·e^{−ε²N/8})."],
    ["Dc0sr0kdBVI","3 points not on a line: each of the 2³ = 8 labelings can be separated by a line (all one class, or one point against the other two), so 3 points are shattered.\n4 points: if one lies inside the triangle of the others, label it + and the other three −: no line works. If they form a convex quadrilateral, give opposite corners the same label (the XOR pattern): no line works.\nSo no 4 points are shattered ⇒ d_VC = 3 (in general d + 1 in d dimensions)."],
  ],
  "68": [
    ["fKM6fcOkXuk","Hoeffding's lemma: if X ∈ [a, b] and E X = 0, then E[e^{λX}] ≤ exp(λ²(b − a)²/8) for all λ. That is sub-Gaussian with variance proxy σ² = (b − a)²/4.\nA sum of n independent such variables is sub-Gaussian with proxy nσ², which gives Hoeffding's inequality P(|X̄ − μ| ≥ t) ≤ 2exp(−2nt²/(b − a)²)."],
    ["tkJd2B98hII","R̂_n = E_σ[sup_{‖w‖≤B} (1/n)·Σ_i σ_i wᵀx_i] with random signs σ_i = ±1. The sup has a closed form: sup_{‖w‖≤B} wᵀv = B‖v‖ with v = (1/n)Σσ_i x_i.\nMonte Carlo: draw 1,000 sign vectors, compute B·‖(1/n)Σσ_i x_i‖ for each and average. It falls like 1/√n."],
    ["tkJd2B98hII","Jensen: E‖Σσ_i x_i‖ ≤ √(E‖Σσ_i x_i‖²) = √(Σ‖x_i‖²), since the cross terms vanish (E[σ_iσ_j] = 0).\nSo R̂_n ≤ (B/n)·√(Σ‖x_i‖²) ≤ B·max‖x‖/√n. Your Monte Carlo estimate should sit a little below this line and halve when n quadruples."],
  ],
  "69": [
    ["U2HRwA7XePU","Suppose x is a local minimum but some y has f(y) < f(x). For t ∈ (0, 1], convexity gives f(x + t(y − x)) ≤ (1 − t)f(x) + t·f(y) < f(x).\nAs t → 0 these points come arbitrarily close to x with smaller values, contradicting local minimality. So every local minimum is global."],
    ["1menqhfNzzo","log-sum-exp: Hessian = diag(p) − ppᵀ with p = softmax(x); vᵀHv = Σp_i v_i² − (Σp_i v_i)² = Var_p(v) ≥ 0 ⇒ convex.\nNegative entropy Σ x_i log x_i on x > 0: Hessian diag(1/x_i) ≻ 0 ⇒ convex.\n‖Ax − b‖²: Hessian 2AᵀA ⪰ 0 ⇒ convex (strictly when A has full column rank)."],
    ["","Project v onto {x ≥ 0, Σx = 1}: minimize ½‖x − v‖². KKT gives x_i = max(v_i − θ, 0) with θ chosen so the result sums to 1.\nAlgorithm: sort v descending into u; find the largest k with u_k − (Σ_{j≤k} u_j − 1)/k > 0; θ = (Σ_{j≤k} u_j − 1)/k. O(n log n).\nExample v = (0.6, 0.6, 0.6): θ = (1.8 − 1)/3 ≈ 0.267 ⇒ x = (⅓, ⅓, ⅓)."],
  ],
  "70": [
    ["wsRznzNgTS0","LP: min cᵀx s.t. Ax = b, x ≥ 0. Lagrangian cᵀx + νᵀ(b − Ax) − λᵀx; its minimum over x is −∞ unless c − Aᵀν − λ = 0. Dual: max bᵀν s.t. Aᵀν ≤ c.\nLeast norm: min ‖x‖² s.t. Ax = b. L = xᵀx + νᵀ(Ax − b); ∇_x = 2x + Aᵀν = 0 ⇒ x = −Aᵀν/2. Dual g(ν) = −¼νᵀAAᵀν − bᵀν, maximized at ν = −2(AAᵀ)⁻¹b ⇒ x∗ = Aᵀ(AAᵀ)⁻¹b, the pseudo-inverse solution, with no duality gap."],
    ["wsRznzNgTS0","For min f(x) s.t. g_i(x) ≤ 0, h_j(x) = 0, the KKT conditions are: primal feasibility (g_i ≤ 0, h_j = 0); dual feasibility (λ_i ≥ 0); complementary slackness (λ_i·g_i(x) = 0); stationarity (∇f + Σλ_i∇g_i + Σν_j∇h_j = 0).\nFor a convex problem satisfying Slater's condition they are necessary and sufficient. To check a QP solution, compute every residual: all should be around 1e−8."],
    ["","1-D: min x s.t. x ≥ 1. Barrier problem: minimize t·x − log(x − 1). Derivative t − 1/(x − 1) = 0 ⇒ x∗(t) = 1 + 1/t.\nThe central path approaches the optimum 1 as t → ∞, and the duality gap is m/t = 1/t (one constraint). The barrier method multiplies t by a factor (e.g. 10) and re-solves with Newton from the previous point."],
  ],
  "71": [
    ["eHGqNvkL4n4","Source p = (0.4, 0.2, 0.2, 0.1, 0.1). Huffman merges the two smallest each time: 0.1 + 0.1 → 0.2; 0.2 + 0.2 → 0.4; 0.2 + 0.4 → 0.6; 0.4 + 0.6 → 1. One resulting code has lengths (1, 3, 3, 3, 3) (other tie-breaks give (2, 2, 2, 3, 3)).\nExpected length = 0.4·1 + 0.6·3 = 2.2 bits. Entropy H = 0.4·1.32 + 2·0.2·2.32 + 2·0.1·3.32 ≈ 2.12 bits. So H ≤ L < H + 1, as guaranteed."],
    ["vVAsh5DAe10","BSC with flip probability f: I(X; Y) = H(Y) − H(Y|X) = H(Y) − H₂(f). H(Y) ≤ 1 bit, reached with a uniform input.\nSo C = 1 − H₂(f), where H₂(f) = −f log₂ f − (1 − f)·log₂(1 − f). f = 0.1: H₂ ≈ 0.469 ⇒ C ≈ 0.531 bits per use. f = 0.5: C = 0."],
    ["cJ_rhZ9DP9k","Arithmetic coding narrows an interval by each symbol's model probability; after the message the interval's width is Π_t q(x_t|x_<t), and about −log₂ of that (+2) bits pick out a point inside it.\nSo the code length ≈ Σ_t −log₂ q(x_t|x_<t): the model's total cross-entropy in bits. An LM with loss L nats/token compresses at L/ln 2 bits per token; 'language modeling is compression' is exactly this."],
  ],
  "72": [
    ["","Check against the worked answers: the VC bound outline (week 67, problem 2), the LP dual (week 70, problem 1), the BSC capacity (week 71, problem 2)."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
  "73": [
    ["8Q_tqwpTpVU","x' = Ax + Bu with u held constant over a step Δ (zero-order hold). Exact solution: x(t + Δ) = e^{ΔA}x(t) + (∫₀^Δ e^{sA} ds)·Bu = e^{ΔA}x(t) + A⁻¹(e^{ΔA} − I)Bu.\nSo Ā = exp(ΔA) and B̄ = (ΔA)⁻¹(exp(ΔA) − I)·ΔB. For a diagonal A (S4D, Mamba) everything is scalar: ā = e^{Δa}, b̄ = (e^{Δa} − 1)/a·b."],
    ["8Q_tqwpTpVU","x_k = Āx_{k−1} + B̄u_k with x_{−1} = 0 ⇒ x_k = Σ_{j=0..k} Ā^{k−j}B̄u_j and y_k = Cx_k = Σ_j CĀ^{k−j}B̄u_j.\nThat is a causal convolution y = K ∗ u with kernel K = (CB̄, CĀB̄, CĀ²B̄, …). Training: compute K once and convolve with an FFT in O(L log L). Inference: run the recurrence, O(1) per token. Only possible when Ā, B̄ don't depend on the input (S4, not Mamba)."],
    ["mmYv3Haj6uc","Each step is the affine map x ↦ ax + b. Applying x ↦ ax + b and then x ↦ a'x + b' gives x ↦ a'(ax + b) + b' = (aa')x + (a'b + b'): the pair (aa', a'b + b').\nComposition of functions is associative, so this operator is too (both bracketings of three steps give (aa'a'', a''a'b + a''b' + b'')). An associative operator lets a parallel (Blelloch) scan compute every prefix state in O(log L) depth, which is how Mamba trains its input-dependent recurrence in parallel."],
  ],
  "74": [
    ["UqJauYELn6c","If the loss only pulls positive pairs together, mapping every input to the same vector gives zero loss: a collapsed, useless solution.\nNegatives in InfoNCE's denominator push different images apart, so collapse costs log N. Without negatives you need another mechanism: a predictor + stop-gradient (BYOL, SimSiam), centering + sharpening (DINO), variance and covariance terms (VICReg), or a reconstruction target (MAE)."],
    ["YPfUiOMYOEE","BYOL: the online network (with a predictor head) predicts the target network's embedding of another view. No gradient flows into the target (stop-gradient), and the target's weights are an exponential moving average of the online weights. The asymmetry plus the slow EMA keeps the two from collapsing together.\nDINO: the student matches the teacher's softmax over K prototypes; the teacher is an EMA of the student, with centering (stops one dimension from dominating) and sharpening (stops the output going uniform)."],
    ["Dp6iICL2dVI","Images are very redundant: with few patches masked, the missing ones can be filled in by interpolating neighbours, without understanding the object. Masking 75% removes that shortcut and forces a holistic model.\nIt also makes pretraining about 3× cheaper: the encoder sees only the 25% visible patches and a light decoder reconstructs pixels. Fine-tuning and linear-probe accuracy peak around 75% on ImageNet."],
  ],
  "75": [
    ["rK2ZBmQHVVs","PageRank: r = βMr + (1 − β)/N·1, with M column-stochastic (M_ij = 1/outdeg(j) if j links to i). Power iteration: start at r = 1/N and repeat until the change is below 1e−10 (about 50 iterations at β = 0.85).\nCheck: r is the eigenvector with eigenvalue 1 of G = βM + ((1 − β)/N)·11ᵀ, normalized to sum to 1; `np.linalg.eig(G)` gives the same vector."],
    ["247Mkqj_wRM","Ã = A + I (self-loops), D̃ its degree matrix, Â = D̃^{−1/2}ÃD̃^{−1/2}. One GCN layer: H' = σ(ÂHW).\nPer node: h'_v = σ(Σ_{u ∈ N(v) ∪ {v}} h_u·W/√(d̃_u d̃_v)): average the neighbours' (and your own) features with symmetric degree normalization, then a shared linear map and a nonlinearity."],
    ["MH4yvtgAR-4","Relabel the nodes with a permutation matrix P: A → PAPᵀ, X → PX. A GCN layer gives σ(PÂPᵀ·PX·W) = σ(PÂXW) = P·σ(ÂXW), since PᵀP = I and σ acts element-wise.\nPermuting the input permutes the output the same way: equivariance. The reason is that message passing only uses sums or means over neighbours, which ignore order. Sum or mean pooling on top makes graph-level outputs invariant."],
  ],
  "76": [
    ["6-ntMIaJpm0","Primal: min ½‖w‖² s.t. y_i(wᵀx_i + b) ≥ 1. L = ½‖w‖² − Σα_i[y_i(wᵀx_i + b) − 1], α_i ≥ 0.\n∂/∂w = 0 ⇒ w = Σα_i y_i x_i; ∂/∂b = 0 ⇒ Σα_i y_i = 0. Substituting: max_α Σα_i − ½ΣΣα_iα_j y_i y_j x_iᵀx_j s.t. α ≥ 0, Σα_i y_i = 0.\nComplementary slackness α_i[y_i(wᵀx_i + b) − 1] = 0: α_i > 0 only for points exactly on the margin, the support vectors. Only inner products appear, so x_iᵀx_j can become a kernel."],
    ["nt63k3bfXS0","Model y ~ Bernoulli(φ), x|y ~ N(μ_y, Σ). Maximizing the joint log-likelihood: φ = (1/n)·Σ1{y_i = 1}; μ_k = the mean of the x_i with y_i = k; Σ = (1/n)·Σ(x_i − μ_{y_i})(x_i − μ_{y_i})ᵀ.\nPosterior log-odds = log[φ·N(x; μ₁, Σ)/((1 − φ)·N(x; μ₀, Σ))]; with a shared Σ the quadratic terms cancel, leaving θᵀx + θ₀ with θ = Σ⁻¹(μ₁ − μ₀). So p(y = 1|x) = σ(θᵀx + θ₀): logistic. GDA assumes more; logistic regression is more robust when the assumption fails."],
    ["dyb_cFywuik","PCA: maximize the projected variance uᵀSu with ‖u‖ = 1 (S = covariance of the centered data). Lagrangian ⇒ Su = λu and the variance is λ, so take the top eigenvectors (equivalently the top right-singular vectors of the centered data).\nICA: if x = As with independent non-Gaussian sources, mixtures are 'more Gaussian' (CLT), so find directions w that make wᵀx as non-Gaussian as possible (kurtosis or negentropy, as in FastICA). Gaussian sources can't be unmixed: every rotation of them looks the same."],
  ],
  "77": [
    ["xsP-S7yKaRA","For symmetric A, each is equivalent to positive definiteness: (1) xᵀAx > 0 for all x ≠ 0; (2) all eigenvalues > 0; (3) all leading principal minors > 0; (4) all pivots > 0; (5) A = RᵀR with R of independent columns (Cholesky exists).\nProof (1) ⇔ (2): A = QΛQᵀ; with y = Qᵀx, xᵀAx = Σλ_i y_i². If all λ_i > 0 this is positive for y ≠ 0. Conversely, x = q_i gives λ_i = q_iᵀAq_i > 0."],
    ["d32WV1rKoVk","Power iteration: x ← Ax/‖Ax‖ finds the top eigenvector at rate |λ₂/λ₁|.\nQR iteration: A₀ = A; factor A_k = Q_kR_k and set A_{k+1} = R_kQ_k = Q_kᵀA_kQ_k (similar, so same eigenvalues). A_k converges to upper triangular (diagonal for symmetric A) with all eigenvalues on the diagonal. Compare both with `np.linalg.eigh`; shifts make QR converge much faster."],
    ["N8O6zd6vTZ8","M_X(t) = E[e^{tX}]. For independent X, Y: M_{X+Y}(t) = E[e^{tX}]·E[e^{tY}] = M_X(t)·M_Y(t).\nPoisson(λ): M(t) = Σ_k e^{tk}e^{−λ}λ^k/k! = exp(λ(e^t − 1)). The product exp(λ₁(e^t − 1))·exp(λ₂(e^t − 1)) = exp((λ₁ + λ₂)(e^t − 1)) is the MGF of Poisson(λ₁ + λ₂), and the MGF determines the distribution."],
    ["J70dP_AECzQ","(X, Y) bivariate normal with means μ_X, μ_Y, std σ_X, σ_Y and correlation ρ. Marginals: X ~ N(μ_X, σ_X²), Y ~ N(μ_Y, σ_Y²).\nConditional: Y | X = x ~ N(μ_Y + ρ(σ_Y/σ_X)(x − μ_X), (1 − ρ²)σ_Y²). The conditional mean is the regression line; the conditional variance doesn't depend on x and shrinks by 1 − ρ². It's the same formula as GP prediction in week 57."],
  ],
  "78": [
    ["","Each has a worked answer in this app: backprop of matmul (week 6, problem 1), the softmax-CE gradient (week 7, problem 3), power-law fitting for Chinchilla (week 21, problem 1), the policy gradient (week 26, problem 3), DPO (week 29, problem 2), online softmax (week 38, problem 1), the ELBO (week 47, problem 1), GP prediction (week 57, problem 1), the Bellman contraction (week 62, problem 1), the VC bound (week 67, problem 2), the SVM dual (week 76, problem 1).\nAttention FLOPs per layer, forward: the Q, K, V and output projections cost 8Td², the scores QKᵀ and the weighted sum PV cost 4T²d (T tokens, width d); training is about 3× the forward. Chinchilla: training compute C ≈ 6ND, and the compute-optimal data is D ≈ 20N."],
    ["","Nothing to write: the Flashcards page schedules them."],
  ],
};

PLAN.checkAnswers = {
  "1": [
    "It maps R² to R³: a 2-vector goes in and a 3-vector comes out. Its two columns are where the two basis vectors land, so every output lies in a plane (at most 2-D) inside R³.",
    "Y = XW + b with X (B, d_in), W (d_in, d_out), b (d_out,) ⇒ Y (B, d_out). The batch is the first dimension (one row per example); b broadcasts across the B rows.",
    "(AB)x = A(Bx): apply B first, then A. So the order matters, and in general AB ≠ BA (rotating then shearing is not shearing then rotating).",
    "cos θ, the cosine of the angle between them: 1 for the same direction, 0 for perpendicular, −1 for opposite. It is also the length of one's projection onto the other.",
    "A batched matrix multiply: for each b, multiply the (i × j) matrix by the (j × k) matrix, summing over j. (B, I, J) and (B, J, K) give (B, I, K), the same as `torch.bmm` or `A @ B`.",
  ],
  "2": [
    "d/dx f(g(x)) = f'(g(x))·g'(x). With σ' = σ(1 − σ): d/dw log σ(wx) = (1/σ(wx))·σ(wx)(1 − σ(wx))·x = (1 − σ(wx))·x.",
    "The same shape as W: entry (i, j) is ∂L/∂W_ij. For Y = XW it is Xᵀ·dY.",
    "Nudge one parameter both ways: (f(θ + h) − f(θ − h))/(2h), with error O(h²), and compare it with the analytic gradient by relative error |a − b|/max(|a|, |b|). Use float64 with h ≈ 1e−5; a relative error below about 1e−7 is a pass (float32 needs h ≈ 1e−3 and a looser bar).",
    "To first order f(θ + δ) ≈ f(θ) + ∇f·δ. For a step of fixed length, ∇f·δ is most negative when δ points along −∇f, so that direction lowers the loss fastest.",
    "Closed form w = (XᵀX)⁻¹Xᵀy (solved with lstsq or QR, never an explicit inverse) is exact and costs O(nd² + d³): fine up to a few thousand features. Use (stochastic) gradient descent for very large n or d, streaming data, or a loss that isn't quadratic; it is also what carries over to neural networks.",
  ],
  "3": [
    "If y = f(x) + ε with ε ~ N(0, σ²), then −log p(y|x) = (y − f(x))²/(2σ²) + log(σ√(2π)). With σ fixed, minimizing the NLL is minimizing squared error. It assumes the noise is Gaussian, independent and of constant variance.",
    "With p = softmax(z) and L = −log p_y: ∂L/∂z_i = p_i − 1[i = y], i.e. p − onehot(y). For a batch mean, divide by B.",
    "log Σ e^{z_i} = m + log Σ e^{z_i − m} with m = max z. It prevents overflow (e^{1000} = inf, then NaN) and log(0) = −inf when every exponent underflows.",
    "Bayes: 0.99·0.01/(0.99·0.01 + 0.01·0.99) = 0.5. Only 50%: the 1% false positives from the 99% healthy people are as many as the true positives.",
    "Y (B, n) = X (B, m)·W (m, n). dX = dY·Wᵀ: (B, n)(n, m) → (B, m). dW = Xᵀ·dY: (m, B)(B, n) → (m, n). These are the only products whose shapes match.",
  ],
  "4": [
    "g = ∇L; m ← β₁m + (1 − β₁)g; v ← β₂v + (1 − β₂)g²; m̂ = m/(1 − β₁^t); v̂ = v/(1 − β₂^t); θ ← θ − η·m̂/(√v̂ + ε). Defaults β₁ = 0.9, β₂ = 0.999, ε = 1e−8.",
    "In a narrow valley the gradient bounces between the steep walls and points only slightly along the floor. Momentum averages gradients: the back-and-forth parts cancel and the steady along-valley part builds up (up to 1/(1 − β) times).",
    "Too high: it overshoots, the loss oscillates or diverges to NaN. Too low: the loss falls very slowly or stalls on plateaus and you run out of budget. Find it with a sweep in factors of about 3 or an LR range test.",
    "Big steps early for fast progress, small steps late so the weights settle into a minimum instead of bouncing with gradient noise. Common: linear warmup, then cosine decay to about 10% of the peak.",
    "Two numbers per parameter (m and v), 8 bytes in fp32, on top of the parameter and its gradient. They usually stay in fp32 even in mixed precision.",
  ],
  "5": [
    "Overfitting: the model is memorizing noise in the training set. Fixes: more data or augmentation, regularization (weight decay, dropout), early stopping, a smaller model.",
    "At eval time every unit is used with no scaling. Dropping units with probability p makes the expected activation (1 − p)·x, so dividing by (1 − p) in training keeps the expectation at x and train and eval activations have the same scale.",
    "L1. Its gradient λ·sign(w) has constant size, so it pushes small weights all the way to exactly 0 (the L1 ball has corners on the axes). L2's gradient 2λw shrinks with w, so weights get small but rarely zero.",
    "The expected error on unseen data of the whole training procedure (model plus hyperparameters), with a spread across folds. It costs k trainings, typically 5 or 10.",
    "Bias: how far the average model (over possible training sets) is from the truth, the error from too-simple assumptions. Variance: how much the learned model changes when the training set changes.",
  ],
  "6": [
    "A node's gradient is complete only after every node that uses it has sent its gradient back. Processing nodes in reverse topological order guarantees all of a node's consumers come before it.",
    "A value used in several places (a + a, a shared weight) gets a gradient from each use, and by the multivariable chain rule they add. Overwriting would keep only the last one. It is also why gradients are zeroed before each backward pass.",
    "dW = Xᵀ·dY: (d_in, B)(B, d_out) → (d_in, d_out), the shape of W. It sums the per-example outer products x_bᵀ·dy_b over the batch.",
    "Forward mode carries derivatives along with values from inputs to outputs (a JVP): one pass per input direction. Reverse mode runs forward, then sends adjoints back from the output (a VJP): one pass per output. Many inputs and one scalar loss, as in training, make reverse mode far cheaper.",
    "Wrong gradients that still let the loss fall: a missing factor, a transpose that goes unnoticed on a square matrix, a sign error in one term, `=` instead of `+=`. Unit tests check the outputs you expected; the gradient check compares against the true derivative of whatever the forward actually computes.",
  ],
  "7": [
    "Forward: a = XW₁ + b₁, h = relu(a), z = hW₂ + b₂, p = softmax(z). Backward (mean over B): dz = (p − Y)/B; dW₂ = hᵀdz; db₂ = column sums of dz; dh = dz·W₂ᵀ; da = dh ⊙ 1[a > 0]; dW₁ = Xᵀda; db₁ = column sums of da.",
    "E[X + Y] = E[X] + E[Y] always (linearity needs no independence). Var(X + Y) = Var X + Var Y only when Cov(X, Y) = 0, e.g. independent; otherwise add 2Cov(X, Y).",
    "Build the cumulative sums c_k = p₁ + … + p_k, draw u ~ U(0, 1), and return the first k with u < c_k (binary search, O(log K)). This is inverse-CDF sampling.",
    "The posterior over the hidden variables under the current parameters: the responsibilities r_ik = P(z_i = k | x_i, θ), in a GMM r_ik ∝ π_k·N(x_i; μ_k, Σ_k). The M step then maximizes the expected complete-data log-likelihood.",
    "KL(p‖q) = Σ p(x) log(p(x)/q(x)) ≥ 0: the extra nats paid for coding data from p with a code built for q. The expectation is under p, so it explodes where p > 0 but q ≈ 0 (forward KL covers all of p's mass), while KL(q‖p) explodes where q > 0 but p ≈ 0 (reverse KL seeks one mode).",
  ],
  "8": [
    "−log(1/27) = log 27 ≈ 3.30. With small random weights the logits are nearly equal and the softmax is uniform. A much higher starting loss means the initial logits are overconfident: scale the last layer down.",
    "With independent, zero-mean w_i and x_i: Var(y) = Σ Var(w_i x_i) = n_in·Var(w)·Var(x). Keeping Var(y) = Var(x) needs Var(w) = 1/n_in; ReLU zeroes half the signal, so Kaiming uses Var(w) = 2/n_in (std √(2/fan_in)).",
    "tanh'(x) = 1 − tanh²(x), which is near 0 when |x| is large (output near ±1). Backprop multiplies by it, so saturated units pass almost no gradient and the weights feeding them stop learning; across layers the gradient vanishes.",
    "Perplexity = exp(cross-entropy in nats per token), or 2^(bits per token). It is the effective number of equally likely choices: a uniform model over 27 characters has perplexity 27.",
    "onehot(i)·E picks row i of E: every other row is multiplied by 0. A lookup computes the same thing without the wasted multiplications, and the gradient goes only into row i.",
  ],
  "9": [
    "They are the principal axes: directions of uncorrelated variance, and each eigenvalue is the variance along its eigenvector. The top one is the direction in which the data spreads most.",
    "Center X (subtract column means) and take X = UΣVᵀ. The principal directions are the columns of V, their variances are σ_i²/(n − 1), and the projected data is XV = UΣ. Keep the top k.",
    "Training: normalize with the current batch's mean and variance and update running averages. Eval: use the stored running mean and variance, so an output doesn't depend on the rest of the batch. Forgetting `model.eval()` is a classic bug.",
    "y = x + F(x) gives ∂y/∂x = I + ∂F/∂x: the identity path carries gradient straight to early layers without shrinking. Each block only has to learn a small correction, and at initialization the network is close to the identity.",
    "L2 adds λθ to the gradient, which Adam then divides by √v̂, so weights with large gradient history are regularized less. AdamW subtracts ηλθ directly (decoupled weight decay), so every weight decays at the same rate.",
  ],
  "10": [
    "On a quadratic with Hessian eigenvalues λ_min … λ_max the step must be below 2/λ_max to stay stable, so along the λ_min direction each step makes only about λ_min/λ_max = 1/κ of the possible progress. Gradient descent needs O(κ·log(1/ε)) steps; large κ is a long narrow valley.",
    "Early on, Adam's second-moment estimate rests on a few samples and the weights are random, so the first updates are large and erratic (with bias correction each first step is about ±η per parameter). Warmup keeps steps small until the moment estimates settle; post-norm transformers especially need it.",
    "Adam + L2: the decay λθ is added to the gradient and goes through the adaptive scaling, θ ← θ − η·m̂/(√v̂ + ε) with m̂ containing λθ. AdamW: θ ← θ − η·(m̂/(√v̂ + ε) + λθ), the decay applied outside the scaling.",
    "16 bytes: bf16 weights (2) + bf16 gradients (2) + fp32 master weights (4) + Adam m (4) + Adam v (4), as counted in the ZeRO paper. Activations come on top.",
    "Heavy-ball momentum takes the gradient at the current point and adds the velocity. Nesterov takes the gradient at the look-ahead point θ + βv, so it corrects before overshooting; on smooth convex problems it reaches O(1/t²) versus O(1/t) for gradient descent.",
  ],
  "11": [
    "Bagging (random forests) averages many deep, high-variance trees fit on bootstrap samples: it reduces variance. Boosting adds shallow, high-bias trees one after another, each fixing the remaining errors: it reduces bias.",
    "Greedily: for each feature and each threshold, compute the drop in impurity (Gini or entropy for classes, variance for regression) of splitting into left and right, weighted by size, and take the best. Recurse until a depth or minimum-samples limit.",
    "Under heavy class imbalance: the many true negatives keep the false-positive rate tiny, so AUC looks great while precision is poor. Report precision-recall (average precision), precision and recall at your operating threshold, or the cost-weighted metric the product cares about.",
    "SE = √(p(1 − p)/n). Example: p = 0.8, n = 1000 gives SE ≈ 0.0126, so a 95% interval is about ±2.5 points.",
    "For squared loss, the negative gradient of the loss with respect to the current prediction F(x) is the residual y − F(x). Each tree fits it, so boosting is gradient descent in function space; for other losses each tree fits the negative gradient (pseudo-residuals).",
  ],
  "12": [
    "Unfold every receptive-field patch into a column of C·k·k values, so the convolution becomes one big matrix multiply: (C_out × C·k·k) times (C·k·k × H_out·W_out). Matrix multiply is the most optimized kernel on any GPU or CPU; the cost is extra memory for the duplicated patches.",
    "`.view` needs the new shape to fit the existing strides without copying; after `transpose` or `permute` the tensor is non-contiguous and `.view` raises. `.reshape` returns a view when it can and copies otherwise; `.contiguous()` copies into row-major order so `.view` works.",
    "(1) The learning rate or a divergence: look at loss and gradient-norm curves just before the NaN. (2) Numerics: log(0), division by zero, softmax without subtracting the max, fp16 overflow. (3) Data: NaN or inf in that batch's inputs or labels. `torch.autograd.set_detect_anomaly(True)` finds the first bad op.",
    "7 × 7: each extra stride-1 3 × 3 layer adds 2 (3 → 5 → 7). It uses fewer weights than one 7 × 7 (27C² vs 49C²) and adds two more nonlinearities.",
    "It captures the Python model into a graph (TorchDynamo) and compiles it (TorchInductor) into fused kernels, Triton on GPU: fewer kernel launches and fewer memory round-trips for chains of elementwise ops. Unsupported code falls back to eager (a graph break).",
  ],
  "13": [
    "(1) Learning rate too high: the loss spikes and the gradient norm explodes; plot both. (2) Bad initialization or scale: activations or logits grow layer by layer; plot per-layer activation statistics. (3) Bad data or numeric overflow: spikes on particular batches; plot per-batch loss with batch ids, and the update-to-weight ratio.",
    "Every matrix factors as A = UΣVᵀ: a rotation (Vᵀ), a scaling of each axis by a non-negative singular value (Σ), and another rotation (U).",
    "KL(p‖q): H(p, q) − H(p) = KL(p‖q). H(p) is fixed by the data, so minimizing cross-entropy is minimizing KL.",
    "Use a paired test on the same examples. Count b (A right, B wrong) and c (A wrong, B right) and run McNemar's test, χ² = (b − c)²/(b + c), or bootstrap the accuracy difference over examples. Pairing removes the variance due to which examples are hard.",
    "Normalizing pre-activations to zero mean and unit variance undoes a bad weight scale: the output doesn't change if W is multiplied by a constant. Activations can't blow up or die whatever the initialization, and the gradient scale is controlled too.",
  ],
  "14": [
    "If the components of q and k are independent with mean 0 and variance 1, q·k = Σ_{i=1..d_k} q_i k_i has variance d_k. Dividing by √d_k brings it back to 1, so the softmax doesn't saturate into a near one-hot with tiny gradients.",
    "Start from bytes (or characters) as the vocabulary. Repeatedly count adjacent pairs in the corpus, merge the most frequent pair into a new token and record the merge, until the target vocabulary size. Encoding replays the merges in the learned order.",
    "Position t may attend only to positions ≤ t. Before the softmax, scores for j > t are set to −inf (`masked_fill` with an upper-triangular mask), so their weights become exactly 0.",
    "x (B, T, C) → Q, K, V each (B, T, C) → view (B, T, h, d) with d = C/h → transpose to (B, h, T, d) → scores QKᵀ (B, h, T, T) → softmax → times V (B, h, T, d) → transpose back to (B, T, h, d) → reshape (B, T, C) → output projection.",
    "Var(X + Y) = Var X + Var Y + 2Cov(X, Y).",
  ],
  "15": [
    "RoPE rotates each 2-D pair of q at position m by angle mθ and of k at position n by nθ. Rotations are orthogonal, so (R_m q)·(R_n k) = qᵀR_mᵀR_n k = qᵀR_{n−m} k: the score depends only on n − m.",
    "The cache scales with the number of KV heads: 8 instead of 32 is 4× smaller (75% saved), with the same 32 query heads.",
    "Pre-norm, x + F(LN(x)), keeps a clean identity path for gradients, so it trains stably without warmup. Post-norm, LN(x + F(x)), puts LayerNorm on the residual path and has large gradients near the output at initialization, so it needs warmup (Xiong et al. 2020).",
    "Top-k keeps a fixed number of most likely tokens. Top-p (nucleus) keeps the smallest set whose probability adds up to at least p, so the count adapts: few tokens when the model is confident, many when it isn't. Both renormalize, then sample.",
    "QᵀQ = I (orthonormal columns), so Q⁻¹ = Qᵀ. It preserves lengths, angles and dot products, ‖Qx‖ = ‖x‖: rotations and reflections.",
  ],
  "16": [
    "Attention: W_qkv 768 × 2304 + bias, W_o 768 × 768 + bias = 4·768² + 4·768 = 2,362,368. MLP: 768 × 3072 + bias and 3072 × 768 + bias = 8·768² + 3840 = 4,722,432. Two LayerNorms: 3,072. Total ≈ 7.09M, about 12d².",
    "A correct model drives the loss on one small batch to about 0 within a few hundred steps. If it can't, there is a bug (label shift, broken backward, mask, learning rate), found in a minute instead of after a day-long run.",
    "The output layer reuses the input embedding matrix E (V × d): logits = h·Eᵀ. It saves V·d parameters (38.6M in GPT-2 small, 50257 × 768) and makes a token's input and output vectors the same.",
    "log(softmax(x)) can overflow in the exp and underflow to log(0) = −inf. log-softmax = x − logsumexp(x), with the max subtracted, is stable and its gradient (onehot − softmax) is exact; `F.cross_entropy` does this in one fused op.",
    "A d-dimensional vector per position that every block reads (through LayerNorm) and writes to (adding attention and MLP outputs). It starts as token plus position embedding and ends as the features that predict the next token; attention is the only place positions exchange information.",
  ],
  "17": [
    "Training compute C ≈ 6·N·D. Per parameter per token: forward is 2 FLOPs (one multiply-add); backward is 4 (gradients with respect to activations and to weights, 2 each).",
    "One bad batch or loss spike can produce a huge gradient that throws the weights far away. Clip the global L2 norm of all gradients, typically to 1.0: if ‖g‖ > c, multiply g by c/‖g‖, keeping its direction and capping its size.",
    "Run k micro-batches of size b and sum their gradients before one optimizer step: the effective batch is k·b (times the number of GPUs). Divide each loss by k so the result is the average. Same math, constant memory, k× longer per step.",
    "(1) Off-by-one targets or a leaky causal mask: the loss looks great and generation is garbage. (2) Train and validation overlap, or duplicated data. (3) Dropout still on during eval, a different tokenizer at eval, or gradient accumulation without dividing the loss. Also a missing `zero_grad`.",
    "A vector-Jacobian product vᵀJ: the output gradient v pulled back to the inputs. Each op computes its VJP directly (for Y = XW, dX = dY·Wᵀ) for about the cost of its forward; the full Jacobian of one d → d layer would have d² entries, and the whole network's would be impossible to store.",
  ],
  "18": [
    "Check that (1) the learning-rate schedule and the tokens per step match; (2) initialization matches (GPT-2 scales residual projections by 1/√(2L)) and weights are tied; (3) the data matches: same tokenizer, dataset and shuffling, and steps are counted the same way. Then numerics: dtype, which parameters get weight decay, gradient clipping.",
    "A commonsense sentence-completion benchmark: a context and 4 endings, 3 of them adversarially generated. For a base model, score each ending by its length-normalized log-likelihood given the context and pick the highest. Accuracy is the fraction right; chance is 25%.",
    "x̂ = (x − μ)/σ and y = γ·x̂ + β over the d features of one token. dγ = Σ over tokens of dy ⊙ x̂, dβ = Σ dy. With g = dy ⊙ γ: dx = (1/σ)·(g − mean(g) − x̂·mean(g ⊙ x̂)), the means over the d features.",
    "Linear warmup (GPT-3: the first 375M tokens), then cosine decay to 10% of the peak, with a smaller peak learning rate for bigger models. Warmup avoids early Adam instability; the decay lets the loss settle at the end.",
    "Save and restore everything that changes: model weights, optimizer state (m, v), the scheduler's step count, the gradient scaler, every RNG state (Python, NumPy, torch, CUDA), and the data loader's position. The resumed loss curve should then overlap the uninterrupted one.",
  ],
  "19": [
    "q, k, v = (x @ W_qkv).split(C, −1); reshape each to (B, h, T, d); att = q @ kᵀ / √d; att = att.masked_fill(tril[:T, :T] == 0, −inf); att = softmax(att, −1); y = att @ v; y = y.transpose(1, 2).reshape(B, T, C); return y @ W_o.",
    "probs = softmax(logits/temperature); sort descending; cum = cumsum(sorted); drop tokens whose cumulative probability before them already exceeds p (always keep the first); renormalize the kept ones; draw with `torch.multinomial`; map the index back through the sort order.",
    "In GPU memory (HBM): one K and one V tensor per layer of shape (B, n_kv_heads, T, head_dim), appended at each step. GPT-2 small: 2 × 12 layers × 1024 tokens × 768 × 2 bytes ≈ 37.7 MB per sequence at full context in bf16.",
    "Model FLOPs utilization = achieved model FLOP/s ÷ the hardware's peak FLOP/s, with achieved = 6·N·(tokens per second), plus attention FLOPs if you count them. 40% MFU on an H100 is 0.4 × 989 TFLOP/s dense bf16.",
    "The backward pass needs every layer's forward activations to compute its local derivatives, so they must all be kept until backprop reaches them: memory grows with depth × batch × width. Gradient checkpointing trades some of that memory for recomputation.",
  ],
  "20": [
    "About 6N: 2N forward plus 4N backward. Attention adds a term that grows with context length T (about 6·L·T·d per token with a causal mask), which matters only for long contexts.",
    "2 (K and V) × L × H × d × T × B × bytes per element (2 in bf16).",
    "fp16 has 5 exponent bits (normal range about 6e−5 to 65504), so small gradients underflow to 0: it needs loss scaling (multiply the loss by S, divide the gradients by S). bf16 keeps fp32's 8 exponent bits, the same range with less precision, so it doesn't.",
    "FLOPs done per byte moved to or from memory. Attainable FLOP/s = min(peak, intensity × bandwidth). The ridge point is peak ÷ bandwidth: about 989 TFLOP/s ÷ 3.35 TB/s ≈ 295 FLOPs per byte on an H100 SXM. Below it a kernel is memory-bound.",
    "Compute for memory: keep activations only at checkpoints (e.g. each block's input) and recompute the rest during backward. It costs about one extra forward pass (about 33% more compute) and cuts activation memory from O(L) to O(√L) with √L checkpoints.",
  ],
  "21": [
    "Kaplan et al. found it best to grow parameters faster than data (N ∝ C^0.73) and trained big models on about 300B tokens. Chinchilla (Hoffmann 2022), matching each run's learning-rate schedule to its length, found N and D should grow equally (both ∝ C^0.5), about 20 tokens per parameter: Chinchilla 70B on 1.4T tokens beat Gopher 280B.",
    "Fix a compute budget C, train several model sizes N, each for D = C/(6N) tokens, and plot final loss against N on a log axis. The curve is U-shaped and its minimum is the compute-optimal N for that C. Repeat for several budgets and fit N_opt(C) and D_opt(C) as power laws.",
    "y = aN^b is a straight line in log-log, log y = log a + b·log N, so a linear fit works and errors are relative. But loss is L = E + A/N^α: the irreducible term E flattens the curve at large N, so a straight-line fit gets the exponent wrong. Fit E jointly (nonlinear least squares), or fit log(L − E).",
    "Bootstrap: resample the (N, loss) points with replacement many times, refit the exponent each time, and take the 2.5th and 97.5th percentiles. Or, if the residuals look well-behaved, use the standard error from the regression's covariance matrix.",
    "About 20 tokens per parameter: 7B × 20 = 140B tokens (about 5.9e21 FLOPs). Real models train much longer (Llama 2 7B saw 2T tokens) because a smaller model trained longer is cheaper to serve.",
  ],
  "22": [
    "2(p − 1)/p times the gradient size, about twice the data: the reduce-scatter sends (p − 1)/p of it and the all-gather another (p − 1)/p. It barely depends on p, which is why ring all-reduce scales.",
    "Stage 1 shards the optimizer states (Adam m and v, fp32 master weights); stage 2 also shards the gradients; stage 3 (FSDP) also shards the parameters, gathering each layer's weights just in time. Model-state memory per GPU: 16Ψ → 4Ψ + 12Ψ/N → 2Ψ + 14Ψ/N → 16Ψ/N.",
    "Megatron style: the first linear (d → 4d) splits W₁ by columns, so each GPU computes its own slice of hidden units and applies the GeLU locally with no communication. The second (4d → d) splits W₂ by rows; each GPU gets a partial sum and one all-reduce adds them.",
    "With p stages, a batch has to fill and drain the pipeline, so stages sit idle at the start and the end. The idle fraction is about (p − 1)/(m + p − 1) with m micro-batches (GPipe), so m ≫ p shrinks it; interleaved schedules shrink it further.",
    "σ²/B: averaging B independent gradients of variance σ² divides the variance by B (the standard deviation by √B). That is why a bigger batch tolerates a bigger learning rate, up to the critical batch size.",
  ],
  "23": [
    "`jit` traces a function and compiles it with XLA; `grad` returns a function that computes the gradient; `vmap` vectorizes a function over a batch axis; `pmap` and `shard_map` run it in parallel across devices (SPMD) with explicit collectives.",
    "JAX transforms a function by tracing it with abstract values. Side effects (prints, global state, in-place mutation, hidden randomness) run only during tracing or are lost, and cached compiled code would silently be wrong. Pure functions make `jit`, `grad` and `vmap` correct and composable; randomness is passed in as explicit keys.",
    "ALiBi uses no position embeddings. Each head adds a linear penalty −m·(i − j) to its attention scores, with a head-specific slope m. The bias depends only on distance and extends naturally to distances never seen in training, so a model trained at 1024 tokens still works at 2048 and beyond.",
    "Models put large attention weight on the first token or two whatever their content, because the softmax must sum to 1 and heads need somewhere to park attention. Evicting those tokens from a sliding-window KV cache breaks generation; StreamingLLM keeps a few sink tokens plus the recent window.",
    "The second derivative (the Hessian): x ← x − H⁻¹∇f. Curvature sets both the direction and the step size, giving quadratic convergence near the minimum and immunity to linear rescaling, but each step costs O(d³) for d parameters.",
  ],
  "24": [
    "The router drifts toward a few experts (rich get richer): those get most tokens and most training, the others die, and overloaded experts drop tokens and slow everything down. An auxiliary loss (Switch: N·Σ f_i·P_i, the fraction routed times the mean router probability per expert) pushes routing toward uniform.",
    "FLOPs per token scale with the active parameters (the top-k experts used plus the shared layers). Memory scales with the total: every expert must be stored and loaded. Mixtral 8x7B: about 47B total, about 13B active.",
    "Turn each document into a set of shingles (word n-grams). For each of k hash functions, keep the minimum hash over the set; two documents' minimums match with probability equal to their Jaccard similarity. Then LSH: split the k values into bands and compare only documents that collide in some band, so near-duplicates are found without checking every pair.",
    "A model's next-token probabilities q can drive an arithmetic coder that spends −log₂ q(x_t | x_<t) bits per token, so the total code length is the model's cross-entropy. Lower loss means better compression and vice versa (Shannon).",
    "Each expert gets a buffer of (tokens in the batch ÷ number of experts) × capacity factor, e.g. 1.25. Tokens routed to a full expert are dropped from it: they skip that MoE layer and pass through on the residual connection. A higher factor means fewer drops but more padding.",
  ],
  "25": [
    "16 bytes per parameter × 7e9 = 112 GB: bf16 weights 14 GB + bf16 gradients 14 + fp32 master weights 28 + Adam m and v 56. That's more than one 80 GB GPU, so shard with ZeRO or FSDP.",
    "FLOPs = 6 × 7e9 × 1e12 = 4.2e22. Throughput = 256 × 989e12 × 0.4 ≈ 1.01e17 FLOP/s. Time ≈ 4.15e5 s ≈ 4.8 days.",
    "When one layer's weights and activations no longer fit or the per-GPU batch gets too small: a very large d_model (tens of billions of parameters and up), or FSDP's all-gathers dominating at scale. Tensor parallelism goes inside a node (fast NVLink); FSDP or data parallelism goes across nodes.",
    "About 20 tokens per parameter: 70B × 20 = 1.4T tokens, exactly what Chinchilla 70B was trained on.",
    "The largest singular value σ_max(A) = max over ‖x‖ = 1 of ‖Ax‖: the most A can stretch a vector. For a symmetric PSD matrix it is the largest eigenvalue; it is the Lipschitz constant of x ↦ Ax.",
  ],
  "26": [
    "V^π(s) = Σ_a π(a|s)·Σ_{s'} P(s'|s, a)·[r(s, a, s') + γV^π(s')].",
    "∇J = ∇∫p_θ(τ)R(τ)dτ = ∫p_θ(τ)·∇log p_θ(τ)·R(τ)dτ, using ∇p = p·∇log p. The dynamics don't depend on θ, so ∇log p_θ(τ) = Σ_t ∇log π_θ(a_t|s_t) and ∇J = E_τ[R(τ)·Σ_t ∇log π_θ(a_t|s_t)], estimated from sampled trajectories.",
    "E[∇log π(a|s)·b(s)] = b(s)·Σ_a ∇π(a|s) = b(s)·∇1 = 0, so subtracting any baseline that doesn't depend on the action leaves the expected gradient unchanged. It lowers variance because R − b is centred, so smaller numbers multiply the noisy score; b(s) ≈ V(s) is close to optimal.",
    "Value iteration needs the model (P and r) to take the expectation over next states in its backup. Q-learning is model-free: it learns from sampled transitions (s, a, r, s') using the max over Q(s', ·).",
    "A distribution π over states with πP = π: a chain started in π stays in π. For an irreducible, aperiodic chain it is unique, the chain converges to it from any start, and π(s) is the long-run fraction of time spent in s.",
  ],
  "27": [
    "The surrogate ratio·advantage is only trustworthy near the old policy, and one batch can push the policy far enough to collapse performance. Clipping the ratio to [1 − ε, 1 + ε] (and taking the min with the unclipped term) removes any reward for moving further in the helpful direction: a cheap trust region without TRPO's second-order constraint.",
    "δ_t = r_t + γV(s_{t+1}) − V(s_t). The k-step advantage is Σ_{l<k} γ^l δ_{t+l} (it telescopes). GAE averages them with weights (1 − λ)λ^{k−1}, giving Â_t = Σ_l (γλ)^l δ_{t+l}, computed backward as Â_t = δ_t + γλÂ_{t+1}. λ = 0 is one-step TD (low variance, biased); λ = 1 is Monte Carlo minus V (unbiased, high variance).",
    "The advantage scale changes with the reward scale and during training, so the effective step size changes: big advantages saturate the clip or overshoot, tiny ones barely move the policy. Normalizing per batch (zero mean, unit std) keeps the gradient scale steady and pushes about half the actions down; without it you retune the learning rate for every reward scale and training is less stable.",
    "E_p[f] = E_q[f·p/q]: estimate an expectation under p with samples from q, weighting each by w = p/q. The variance blows up when q is small where p·f is large: E_q[w²] − 1 = χ²(p‖q), which grows exponentially with the KL and with sequence length (a product of per-token ratios). That's why PPO clips and why off-policy data must stay close to the current policy.",
    "The actor is the policy π_θ(a|s), what to do, updated by policy gradients weighted by advantages. The critic is a value function V_φ(s) (or Q), how good a state is, trained by regression on returns or TD targets; it supplies the baseline and advantages that cut the variance.",
  ],
  "28": [
    "With B = 0, W + BA equals W at the start, so fine-tuning begins from exactly the pretrained model. A is random so that B's gradient, g·(Ax)ᵀ, is non-zero; if both were zero neither would ever get a gradient.",
    "The best rank-k approximation of A in Frobenius (and spectral) norm is the truncated SVD A_k = Σ_{i≤k} σ_i u_i v_iᵀ, with error √(Σ_{i>k} σ_i²) in Frobenius norm and σ_{k+1} in spectral norm.",
    "You want the model to learn to write responses, not to imitate prompts (user text, templates, system prompts). Masking prompt labels (−100) puts all the gradient on response tokens, so long prompts don't dominate the loss.",
    "The frozen base weights are stored in 4-bit NF4, with the quantization scales quantized again (double quantization) and the optimizer state paged. The LoRA adapters train in bf16; base weights are dequantized to bf16 on the fly for each matmul, and gradients flow through them to the adapters only.",
    "W_merged = W + (α/r)·BA, computed once per adapted layer; then serve with no extra latency. With a QLoRA base, merge into a bf16 copy of the weights. Keep the adapter separate if you want to swap adapters.",
  ],
  "29": [
    "For one prompt, maximize Σ_y π(y)r(y) − β·Σ_y π(y)·log(π(y)/π_ref(y)) subject to Σ_y π(y) = 1. Setting the Lagrangian's derivative to zero: r(y) − β(log(π(y)/π_ref(y)) + 1) + λ = 0 ⇒ π∗(y) = π_ref(y)·exp(r(y)/β)/Z with Z = Σ_y π_ref(y)·exp(r(y)/β).",
    "P(y_w ≻ y_l) = σ(r(y_w) − r(y_l)) = e^{r_w}/(e^{r_w} + e^{r_l}): every item has a hidden score and the preference probability depends only on the difference. A reward model is fit by maximizing the likelihood of observed comparisons, i.e. minimizing −log σ(r_w − r_l).",
    "How tightly the policy is held to the reference. Large β: a small change in log-ratios already satisfies the loss, so the policy stays close to π_ref. Small β: it moves far to fit the preferences, risking overfitting and degenerate outputs. Typical values are 0.1–0.5.",
    "Win rate p̂ = wins/n, counting ties as ½, with interval p̂ ± 1.96·√(p̂(1 − p̂)/n) (or Wilson), or bootstrap over prompts. n = 500 at p̂ ≈ 0.5 gives about ±4.4 points. With an LLM judge, also swap the A/B order to cancel position bias.",
    "r̂(x, y) = β·log(π_θ(y|x)/π_ref(y|x)), plus β·log Z(x), which cancels when two responses are compared. It comes from inverting π∗ = π_ref·exp(r/β)/Z: the policy itself defines a reward, so no separate reward model is needed.",
  ],
  "30": [
    "(1) The policy (actor), the LM being trained. (2) The reference, a frozen SFT copy for the KL penalty. (3) The reward model, trained on preferences and frozen, which scores responses. (4) The value model (critic), which predicts return per token for GAE advantages. Four models in memory is why PPO-RLHF is expensive.",
    "Sample G responses per prompt, score each, and give every token of response i the advantage Â_i = (r_i − mean(r))/std(r). The group mean replaces a learned baseline V(s).",
    "Reverse KL, KL(q‖p) minimized over q: it heavily penalizes q for putting mass where p is small, so q locks onto one mode. Forward KL, KL(p‖q), makes q cover all of p's modes. The RLHF penalty KL(π‖π_ref) is the reverse direction in π.",
    "Liu et al. (2025, 'Understanding R1-Zero-like training') show two biases in GRPO. Dividing each response's loss by its length makes long wrong answers cost less per token, so responses grow longer; dividing by the group's std over-weights questions that are too easy or too hard. Dr. GRPO drops both and matches accuracy with fewer tokens.",
    "Beam search (approximately the most likely sequence) when there is one right output: translation, speech recognition, short structured outputs. Sampling (temperature, top-p) for open-ended text and chat, where beam search is bland and repetitive, and for RL exploration and best-of-n. Greedy for deterministic evals.",
  ],
  "31": [
    "From π∗ = π_ref·exp(r/β)/Z: r(x, y) = β·log(π∗(y|x)/π_ref(y|x)) + β·log Z(x). Put that into Bradley–Terry, P(y_w ≻ y_l) = σ(r_w − r_l); Z(x) cancels. Replace π∗ by π_θ and maximize the likelihood: L = −E log σ(β·log(π_θ(y_w|x)/π_ref(y_w|x)) − β·log(π_θ(y_l|x)/π_ref(y_l|x))).",
    "∇_θ E_{τ~p_θ}[R(τ)] = E[R(τ)·∇log p_θ(τ)] = E[Σ_t ∇log π_θ(a_t|s_t)·R(τ)], because the dynamics don't depend on θ. By causality R(τ) can be replaced with the reward-to-go G_t, and a baseline b(s_t) subtracted. Worked in week 26, problem 3.",
    "PPO needs per-token advantages, and with one sample per prompt the only baseline is a learned V(s) (via GAE), a second network as big as the policy. GRPO samples a group of G responses per prompt and uses their mean reward as the baseline: G samples instead of a value model, its memory and its training loss.",
    "−KL(p‖q) = Σ p·log(q/p) ≤ log Σ p·(q/p) = log Σ_{p>0} q ≤ log 1 = 0, by Jensen (log is concave). Equality needs q/p constant on p's support, i.e. q = p. (Gibbs' inequality.)",
    "The rank r of the update ΔW = BA: how many independent directions each layer can change, with r·(d_in + d_out) trainable parameters. Small r (8–64) often matches full fine-tuning on narrow tasks; tasks that need new knowledge or long-horizon RL can need more. α/r scales the update.",
  ],
  "32": [
    "Var(Y) = E[Var(Y|X)] + Var(E[Y|X]): the average variance within groups plus the variance between group means.",
    "Prompt q, samples o_1 … o_G, rewards r_i, Â_i = (r_i − mean r)/std r, ρ_{i,t} = π_θ(o_{i,t}|q, o_{i,<t})/π_old(o_{i,t}|q, o_{i,<t}). Maximize J = (1/G)·Σ_i (1/|o_i|)·Σ_t [min(ρ_{i,t}Â_i, clip(ρ_{i,t}, 1 − ε, 1 + ε)Â_i) − β·KL_{i,t}], with the per-token KL estimate π_ref/π_θ − log(π_ref/π_θ) − 1.",
    "A program can check the answer exactly: a math answer matches, unit tests pass, a Countdown expression is valid and equals the target. There is no reward model to exploit or train and no human labels, and the reward is cheap and noise-free, so RL can run long without over-optimizing a learned reward. It only covers tasks with checkable answers.",
    "LoRA (adapters only, so tiny optimizer state); bf16 weights (0.5B × 2 bytes = 1 GB); the reference model = the base with adapters switched off (no second copy); gradient checkpointing; a small group or micro-batches with gradient accumulation; a short maximum completion length; a modest KV-cache budget for generation (vLLM or HF generate).",
    "A reward for the output's shape, e.g. reasoning inside think tags and one final answer tag. It can be gamed with empty or junk content inside correct tags, or several answer tags, or by dominating the correctness reward. Keep it small next to correctness, require exactly one well-formed answer, and read samples.",
  ],
  "33": [
    "Threads: I/O-bound work with blocking libraries (the GIL is released during I/O). asyncio: very many concurrent I/O tasks (thousands of sockets) in one thread with explicit await points. Processes: CPU-bound Python, because the GIL stops threads from running Python bytecode in parallel.",
    "The result depends on how the threads' operations interleave: two threads doing `count += 1` (read, add, write) can both read the same value, losing one increment. A lock makes the read-modify-write a critical section that only one thread runs at a time (`with lock: count += 1`).",
    "Separate what will change: a small core data model with methods that match the operations, pure functions for the logic, storage behind one interface, and no baked-in assumptions (one user, in-memory, wall-clock time). Keep tests for each level so refactoring is safe. Later levels then add methods instead of forcing a rewrite.",
    "Your first pick is right with probability 1/3, and the host, who knows where the car is and always opens a goat door, doesn't change that. The remaining 2/3 all sits on the other closed door, so switching wins 2/3 of the time.",
    "6. Let E₀ be the expected flips from scratch and E₁ after a head. E₀ = 1 + ½E₁ + ½E₀ and E₁ = 1 + ½·0 + ½E₀. So E₀ = 2 + E₁ and E₁ = 1 + E₀/2, giving E₀ = 3 + E₀/2, so E₀ = 6.",
  ],
  "34": [
    "Sample n ≥ k answers, c of them correct. pass@k = 1 − C(n − c, k)/C(n, k): the chance that k answers drawn without replacement from the n include a correct one. Averaged over problems it is unbiased, unlike 1 − (1 − c/n)^k. Compute it stably as 1 − Π_{i=n−c+1..n}(1 − k/i).",
    "Longer chains of thought (checking, backtracking, trying alternatives) solve more problems, so correctness-rewarded RL reinforces them. Part of the growth can be an artifact: GRPO's per-response length normalization makes long wrong answers cheaper per token (the Dr. GRPO critique). The maximum length caps it.",
    "Countdown: an expression that equals the target but reuses or skips numbers, when the checker only evaluates the expression. Math: writing several answers or a hedge when the checker accepts any matching number. Code: special-casing the tests or exiting early with success. Fix the checker, then read samples.",
    "β·KL(π‖π_ref) holds the policy near the reference. Higher β: steadier training, less drift and less hacking, but slower reward gains and less length growth. β = 0, used by many R1-Zero recipes, lets the policy move freely; with verifiable rewards that works but format or language can drift. Show reward, KL and length curves for each β.",
    "Better answers from more compute at inference rather than in training: longer chains of thought, sampling many answers and voting (self-consistency) or picking with a verifier (best-of-n), or searching over reasoning steps. On reasoning tasks accuracy grows roughly linearly in the log of inference compute.",
  ],
  "35": [
    "Item difficulty varies a lot and both models see the same items, so their errors are correlated. A paired test works on per-item differences, which removes the difficulty variance: same data, a much smaller standard error, more power than comparing two independent accuracies.",
    "For two independent accuracies near 70%, detecting 2 points at α = 0.05 with 80% power needs n ≈ (1.96 + 0.84)²·2p(1 − p)/0.02² ≈ 8,200 items. A paired comparison needs about (1.96 + 0.84)²·(discordance rate)/0.02²: roughly 3,000 items if the two models disagree on 15% of them.",
    "Resample your data with replacement many times, recompute the statistic each time, and use the spread of those values as its sampling distribution (standard error, confidence interval).",
    "Compare it with human labels on a few hundred items (agreement, Cohen's κ), test position bias (swap A and B), length bias and self-preference, check it gives the same verdict twice, and read the disagreements. Give it a rubric and ask for its reasoning.",
    "Test items, or close paraphrases, were in the training data, so the score measures memory, not skill. Tests: n-gram overlap between the benchmark and the training corpus; scores on items published before vs after the training cutoff; whether the model completes the exact question text; and whether scores drop on rewritten or perturbed versions.",
  ],
  "36": [
    "Lead with the claim and the number, with its interval across seeds. Then the baseline and the one ablation that rules out the obvious alternative (it isn't just the format reward, or more training tokens). Then what failed and the limits (model size, task), and the next experiment. Pre-empt 'is it real?' with seeds, a paired test and a held-out task.",
    "The evaluation items, with replacement, keeping each item's pair of scores (model A, model B) together, then recompute the mean difference each time. Resampling pairs preserves the correlation between the models.",
    "The probability that a test rejects the null when a true effect of a given size exists: 1 − β, where β is the type II error rate. It grows with effect size, sample size and α and falls with noise; aim for 80%.",
    "Anyone can list what they built. Interviews test judgment: why that question, why this design over the alternatives, why you believe the result, what would change your mind. 'Why' answers show research taste and that you understood and own the work.",
    "When several tests back one claim (many benchmarks, ablations, hyperparameters) and you'd report whichever comes out significant: 20 tests at α = 0.05 give one false positive on average. Use Bonferroni, Holm, or Benjamini–Hochberg (false discovery rate), and name your primary comparison before you run.",
  ],
  "37": [
    "32 threads that execute the same instruction together (SIMT). If threads in a warp take different branches, the warp runs each path in turn with the other threads masked off, so throughput falls by the number of paths.",
    "HBM (global memory): 80 GB at about 3.35 TB/s on an H100 SXM. Shared memory / L1: up to about 228 KB per SM, 132 SMs, with roughly 10× HBM's bandwidth in aggregate and much lower latency. Registers are faster still.",
    "Each separate op reads its inputs from HBM and writes its output back; for chains of elementwise ops that traffic, not the math, is the cost. A fused kernel reads once, does every op in registers and writes once, and also saves the launch overheads.",
    "C_ij = Σ_k A_ik·B_kj, and a sum can be split into chunks: tiling accumulates partial products over k-blocks, C_IJ = Σ_K A_IK·B_KJ, the same rule as scalar matmul applied to blocks. In floating point the last bits can differ because the order of additions changes.",
    "Memory-bound: a handful of FLOPs per element (max, subtract, exp, sum, divide) for every element read and written, about 1 FLOP per byte, far below the H100's ridge point of about 300. That's why fusing it into the attention kernel pays off.",
  ],
  "38": [
    "Standard attention writes the T × T score and probability matrices to HBM and reads them back, so it is memory-bound. FlashAttention tiles Q, K, V into SRAM, computes the softmax online and never stores the T × T matrix, and it recomputes attention in the backward pass instead of saving it. A few more FLOPs, far fewer HBM bytes, 2–4× faster.",
    "Keep a running max m, running sum ℓ and output accumulator o. For a new block of scores s: m' = max(m, max s); ℓ' = e^{m − m'}·ℓ + Σ_j e^{s_j − m'}; o' = e^{m − m'}·o + Σ_j e^{s_j − m'}·v_j. At the end the output is o/ℓ. The factor e^{m − m'} rescales everything computed with the old max.",
    "The output O and one log-sum-exp per row, L = m + log ℓ (O(T) numbers per head), along with Q, K and V. The backward pass recomputes the attention probabilities block by block from Q, K and L instead of storing the T × T matrix.",
    "Block sizes (BLOCK_M, BLOCK_N, BLOCK_K), `num_warps`, `num_stages` (software-pipelining depth) and sometimes the group size for L2 reuse. It benchmarks each configuration for the given input shapes, keyed by shape, and caches the fastest.",
    "For a query block covering rows [a, b) and a key block covering columns [c, d): if c ≥ b every key is after every query, so the whole block is masked and skipped; if d ≤ a + 1 it is fully visible and needs no mask; only blocks on the diagonal apply the mask. About half the blocks are skipped, so causal attention costs about half.",
  ],
  "39": [
    "Accept a draft token x with probability min(1, p(x)/q(x)); on rejection, sample from the residual max(0, p − q), normalized. P(output x) = q(x)·min(1, p(x)/q(x)) + P(reject)·max(0, p(x) − q(x))/Σ max(0, p − q) = min(p, q) + max(0, p − q) = p(x), since P(reject) = Σ max(0, p − q). The output is exactly the target model's distribution; only the speed changes.",
    "Per-channel: each output channel (row) gets its own scale, so one outlier channel doesn't stretch the scale for all the others. With one scale per tensor, channels with small weights get only a few effective levels and large rounding error. The cost is a vector of scales instead of one number.",
    "KV-cache memory waste. Reserving a contiguous max-length buffer per request wastes 60–80% of the cache on reserved-but-unused space and fragmentation. PagedAttention stores the cache in fixed-size blocks mapped through a block table, like virtual memory: almost no waste, bigger batches, and shared prefixes (copy-on-write).",
    "The error e ~ U(−Δ/2, Δ/2), so Var(e) = Δ²/12.",
    "Static batching waits for every sequence in the batch to finish before starting new ones, so the slots of short requests sit idle. Continuous (iteration-level) batching adds and removes requests at every decode step, keeping the GPU full: much higher throughput and less queueing.",
  ],
  "40": [
    "Assume 500 prompt and 250 output tokens per request and bf16 (140 GB of weights, so at least 2 H100s per replica, 8 in practice for KV room). Decode: 10k × 250 = 2.5M tokens/s × 2N = 1.4e11 FLOPs ≈ 3.5e17 FLOP/s. Prefill: 10k × 500 × 1.4e11 = 7e17. Total ≈ 1e18 FLOP/s; at about 4e14 effective per H100 (40% of 989 TFLOP/s) that's about 2,600 GPUs. Then check memory-bound decode, KV memory per batch and the latency SLO; FP8 roughly halves it.",
    "L = λW: the average number in the system equals the arrival rate times the average time in the system. At 10k QPS and 2 s average latency, 20,000 requests are in flight, so the fleet must hold 20k concurrent KV caches.",
    "Prefill is compute-bound: all prompt tokens go through together as big matmuls with high arithmetic intensity. Decode is memory-bandwidth-bound: one token per sequence per step means every weight and the KV cache are read for very few FLOPs; batching raises its intensity.",
    "Running prefill and decode on separate GPU pools (DistServe, Splitwise, Mooncake) and shipping each request's KV cache from the prefill pool to the decode pool. Each phase gets its own parallelism and batch size, and long prefills stop stalling ongoing decodes, which helps time-to-first-token and inter-token latency at the cost of KV transfer bandwidth.",
    "(1) Requirements: functional, non-functional, scale numbers. (2) Data: sources, labels, pipelines, privacy. (3) Model: baseline, then the main model, and why. (4) Training infra: compute math, parallelism, checkpoints. (5) Eval: offline metrics with error bars, online A/B. (6) Serving: latency budget, batching, caching, KV cache. (7) Monitoring: drift, quality, cost, safety. (8) Cost: tokens/s, $ per 1M tokens, GPU count.",
  ],
  "41": [
    "Every layer reads from and adds to one d-dimensional vector per position, the residual stream. Attention heads move information between positions; MLPs process it within a position. Because everything is added, the logits are a sum of contributions from every component (direct logit attribution), and components talk to each other through subspaces of the stream.",
    "Run the model on a clean input (behaviour present) and a corrupted one (behaviour absent, e.g. a different name). Copy one component's activation (layer, head, position) from the clean run into the corrupted run and measure how much the output metric, such as a logit difference, recovers. Large recovery means the component matters; sweep layers × positions to map the circuit.",
    "They continue repeated patterns: if A B appeared earlier, at the next A they predict B (in-context copying). Two heads: a previous-token head in an earlier layer writes 'the token before me was A' into each position; the induction head in a later layer matches its current A against those keys (K-composition), attends to the B that followed and copies it.",
    "Apply the final LayerNorm and the unembedding to the residual stream at an intermediate layer to read off which tokens the model would predict at that depth. It shows predictions forming across layers; the tuned lens adds a learned affine map per layer to correct for drift between layers.",
    "Exactly orthogonal directions run out at 512, but nearly orthogonal ones don't: random unit vectors in 512 dimensions have cosines with std 1/√512 ≈ 0.044, and by Johnson–Lindenstrauss exponentially many (about exp(c·ε²·d)) can keep every pairwise |cos| ≤ ε. If features are rarely active together, that small interference is tolerable: superposition.",
  ],
  "42": [
    "A model represents more features than it has dimensions by giving them nearly orthogonal directions, relying on sparsity (few features active at once) to keep the interference small. One consequence is polysemantic neurons (Toy Models of Superposition, Elhage et al. 2022).",
    "An SAE latent that never or almost never fires, so it gets no gradient and wastes capacity. Detect it by tracking firing frequency over many tokens (e.g. zero fires in 10M). Fix: resample it toward inputs the SAE reconstructs badly, add an auxiliary loss (AuxK for TopK SAEs), initialize better, or lower the L1 coefficient.",
    "L1: simple, but it shrinks the values of active latents (shrinkage bias) and sets sparsity only indirectly through its coefficient. TopK: sets L0 exactly with no shrinkage and a better reconstruction-vs-sparsity frontier, but every token gets the same k and dead latents need AuxK. JumpReLU and BatchTopK sit in between.",
    "Read top-activating examples across the whole activation range, not just the maximum; check precision and recall (fires on the concept, not on look-alikes) with an automated or human explainer; test causally (steer or ablate it and check the predicted change in output); check it reappears in SAEs trained with other seeds or sizes; rule out a plain token or position feature.",
    "Adding a multiple of a feature's direction (an SAE decoder vector or a contrastive mean difference) to the residual stream during the forward pass to change behaviour; Golden Gate Claude clamped one feature high. It tests whether the feature causally controls what you think it does.",
  ],
  "43": [
    "Standard attention is memory-bound: it writes the T × T scores and probabilities to HBM and reads them back. FlashAttention keeps tiles of Q, K, V in SRAM, uses an online softmax, never stores the T × T matrix and recomputes it in the backward pass. Slightly more FLOPs, far fewer bytes moved, 2–4× faster.",
    "Specific and falsifiable (a measurable prediction that could come out either way), interesting whichever way it comes out, doable on your compute in about three weeks, built on a baseline you can reproduce, and aimed at the team you want. Example: 'Does GRPO on Countdown improve unseen arithmetic, and which part of the reward drives it?'",
    "Write it as runs × time per run, measured with one pilot run. Example: 3 conditions × 3 seeds + a baseline = 12 runs; if the pilot takes 1.5 h that's about 18 GPU-hours. For 12 GB: a ≤ 0.5B model in bf16 (about 1 GB), LoRA adapters, gradient checkpointing, a small group with micro-batches, completions ≤ 512 tokens. If the plan doesn't fit, cut conditions, not seeds.",
    "Decide before running: the primary metric, the effect size that counts (e.g. ≥ 5 points over the baseline on held-out tasks, 95% interval excluding 0 across ≥ 3 seeds), and what you'll conclude if the result is null. A clean negative result with good controls is also a success.",
    "Running max m, sum ℓ, output o. New block with scores s: m' = max(m, max s); ℓ' = e^{m − m'}·ℓ + Σ e^{s − m'}; o' = e^{m − m'}·o + Σ_j e^{s_j − m'}·v_j. Output o/ℓ at the end.",
  ],
  "44": [
    "At least 3, and 5 if runs are cheap, because seed-to-seed variance in RL and small-model training is often as large as the effects being compared. Estimate the seed std σ from a pilot and pick n so the 95% half-width of the difference between two arms, 1.96·σ·√(2/n), is smaller than the effect you care about.",
    "The published or standard number you build on, e.g. the base model's Countdown accuracy and a standard GRPO reward curve, or nanoGPT's loss at a given step. Set the tolerance from seed variance (within 1–2 points, or within the reported error bars). If you can't match it, find out why before going further.",
    "Write the expected direction and rough size (e.g. 'GRPO raises Countdown accuracy by 20+ points but transfers only about 5 points to unseen arithmetic, and the transfer vanishes without the format reward') and what result would change your plan. Compare against it afterwards: the surprises are where the insight is.",
    "To compare the means of two independent groups whose variances or sizes may differ, e.g. final scores of two methods over seeds. It doesn't assume equal variances (Welch–Satterthwaite degrees of freedom), so it's the safe default over Student's t. Paired data, such as the same items, needs a paired test instead.",
    "Log every run's full config, git commit, seed, data version and environment (W&B, or a JSON plus a metrics CSV per run), save metrics every step, and make every plot with a script that reads runs by id, never by hand. Tag each run with the question it answers.",
  ],
  "45": [
    "The one that tests the most plausible other explanation of your main result. If GRPO seems to generalize: is it only the output format (drop the format reward, or evaluate with the format fixed), or just more training (match SFT compute)? Run that one first.",
    "Sort the m p-values p₍₁₎ ≤ … ≤ p₍m₎. For i = 1, 2, …, reject H₍i₎ while p₍i₎ ≤ α/(m − i + 1); at the first failure stop and keep all the rest. It controls the family-wise error rate at α, like Bonferroni, but is always at least as powerful.",
    "Report the difference with a 95% interval (a paired bootstrap over items, or a t interval over seeds), and a standardized effect such as Cohen's d if useful. Example: '+6.2 points [3.1, 9.4] over 5 seeds'. If the interval includes 0 or only tiny effects, say so.",
    "One variable at a time, everything else identical (seeds, data order, compute budget, eval set), and checked by diffing the logged configs of the two runs. If two things changed, you can't say which one caused the effect.",
    "'Is it significant across seeds, and against a tuned baseline?', then 'does it hold for another model size or task, or is it a quirk of your setup?', then 'what is the simplest other explanation, and did you rule it out?'. Have the seeds, the tuned baseline and the key ablation ready.",
  ],
  "46": [
    "About 150 words: the problem in one plain sentence, what you did in one sentence, the headline number, why it matters to the team you're applying to, and that the code and write-up are public. E.g. 'I tested whether RL with checkable rewards on one puzzle teaches general arithmetic. GRPO on a 0.5B model raised Countdown accuracy from X to Y and transferred Z points to unseen arithmetic, mostly thanks to…'",
    "Question and why it matters (1 min); setup and baseline (2 min); the method with one derivation on the board, e.g. the GRPO advantage and clipped objective or the DPO loss from the KL-regularized objective (3 min); results with error bars and the key ablation (2 min); what failed, limits and next steps (2 min).",
    "Say it before you're asked: usually scale (one small model, one task family), few seeds, a baseline tuned less hard than your method, or an eval that may not measure what you claim. Add how you'd fix it and what you expect. Interviewers trust candidates who know the limits of their results.",
    "The experiment that tests whether the result holds at scale (a 1.5B–7B model, more tasks), more seeds for tighter intervals, and the next question your result raised. Say what you expect to happen, so it's a prediction, not a wish.",
    "E.g. the GRPO advantage (test: zero mean and unit std within each group, and all-equal rewards give zero advantage), the online softmax (matches `torch.softmax` to 1e−6), or the DPO loss (matches a hand-computed example). Every key equation in the write-up should have a test.",
  ],
  "47": [
    "log p(x) = log E_q[p(x, z)/q(z|x)] ≥ E_q[log p(x, z) − log q(z|x)] = ELBO, by Jensen (log is concave). Rearranged: ELBO = E_q[log p(x|z)] − KL(q(z|x)‖p(z)).",
    "log p(x) − ELBO = KL(q(z|x)‖p(z|x)) ≥ 0. It is zero exactly when q equals the true posterior; a limited q family and amortization keep it positive in practice.",
    "The pathwise gradient uses ∇f, how f changes with z; the score-function estimator only sees f's value times a zero-mean noisy score, so it needs many samples and baselines. Example f(z) = z², q = N(μ, 1): variance 4 (pathwise) vs μ⁴ + 14μ² + 15 (score function).",
    "KL = ½·(μ² + σ² − log σ² − 1), summed over dimensions for a diagonal Gaussian.",
    "STAR in two minutes: Situation (one line of context), Task (what was at stake), Action (how you disagreed: with data, in private, proposing an experiment to settle it, respectfully), Result (what happened, measured, and what you learned, even if you were wrong). Show you disagree with evidence and commit once a decision is made.",
  ],
  "48": [
    "The encoder's q(z|x) collapses to the prior p(z): z carries no information and the decoder ignores it, common with strong autoregressive decoders. Detect it with a KL term near 0 per latent dimension, few active units (the variance over x of E_q[z] is tiny), and reconstructions that don't change when z changes.",
    "β multiplies the KL term: loss = reconstruction + β·KL. β > 1 pushes the code toward the prior (less information, more disentangled, blurrier reconstructions); β < 1 lets more information into z (sharper reconstructions, a less regular latent space). It moves you along the rate-distortion curve.",
    "Importance sampling with q as the proposal: log p(x) ≈ logsumexp_k(log p(x, z_k) − log q(z_k|x)) − log K with z_k ~ q(z|x) and K in the hundreds or thousands (the IWAE bound, tighter than the ELBO).",
    "(1) Traffic: is 50k QPS the peak, how many tokens per request, what latency target (time to first token, total)? (2) Grounding and actions: which sources must answers use (docs, account data), and can it act (refunds) or only answer? (3) Quality and safety: how success is measured (resolution rate, escalations, CSAT) and what must never happen (PII leaks, wrong policy answers). These decide model size, RAG design, caching and cost.",
    "A Gaussian decoder's likelihood is squared error, and the posterior is uncertain about z, so the decoder outputs the average of the plausible images, which is blurry; the ELBO also forces q to cover the data's mass. A GAN has no likelihood term and its discriminator punishes blur directly, so samples are sharp but may miss modes.",
  ],
  "49": [
    "Cut the image into P × P patches (16 × 16 gives 196 patches for 224 × 224), flatten each and project it linearly to d dimensions (the same as a stride-P convolution), add learned position embeddings, prepend a [CLS] token, and run a standard transformer encoder.",
    "Normalize image and text embeddings I and T; logits = I·Tᵀ/τ (N × N); labels = arange(N); loss = (CE(logits, labels) + CE(logitsᵀ, labels))/2.",
    "Non-maximum suppression: sort detections by score, keep the best, delete same-class boxes that overlap it with IoU above a threshold (e.g. 0.5), repeat. It fails in crowds where real objects overlap heavily (one gets deleted) and depends on a hand-set threshold; Soft-NMS or set prediction (DETR) avoid it.",
    "Per class: sort detections by confidence; each is a true positive if it matches a not-yet-matched ground-truth box with IoU ≥ threshold, else a false positive; build the precision-recall curve and take its (interpolated) area, AP. mAP is the mean over classes; COCO also averages over IoU thresholds 0.5:0.95.",
    "Only the assistant's answer tokens. The image tokens (projected patch features) and the user's instruction are inputs with masked labels; the loss trains the model to generate responses conditioned on them.",
  ],
  "50": [
    "q(x_t|x₀) = N(√ᾱ_t·x₀, (1 − ᾱ_t)I) with ᾱ_t = Π_{s≤t}(1 − β_s); sample x_t = √ᾱ_t·x₀ + √(1 − ᾱ_t)·ε.",
    "The added noise: ε_θ(x_t, t). Loss: E_{t, x₀, ε}‖ε − ε_θ(√ᾱ_t·x₀ + √(1 − ᾱ_t)·ε, t)‖² with t uniform, the 'simple' loss, which is a reweighted ELBO.",
    "A linear β_t destroys information too fast: ᾱ_t is near 0 for the last part of the chain, so many steps are spent on near-pure noise, especially at low resolution. The cosine schedule (Nichol & Dhariwal 2021) makes ᾱ_t fall smoothly like cos², spreading the signal-to-noise ratio more evenly over steps: better likelihood and samples with fewer steps.",
    "Dividing teacher and student logits by T > 1 softens the teacher's output and reveals how it ranks the wrong classes ('dark knowledge': a 7 looks more like a 1 than like a cat), which a near one-hot output hides. Multiply the distillation loss by T² to keep the gradient scale.",
    "bf16 has 8 exponent bits, fp32's range (about 1e−38 to 3e38), so small gradients don't underflow. fp16 has 5 (smallest normal about 6e−5), so gradients underflow to zero unless the loss is scaled up first. bf16 pays with less precision: 8 significand bits vs fp16's 11.",
  ],
  "51": [
    "For invertible z = f(x): p_X(x) = p_Z(f(x))·|det ∂f/∂x|, so log p_X(x) = log p_Z(f(x)) + log|det J_f(x)|.",
    "Half the dimensions pass through unchanged and set an elementwise affine map of the other half. Inverting just subtracts t and divides by exp(s), and the networks s and t are never inverted. The Jacobian is triangular, so log|det| = Σ s(x_a), O(d).",
    "Flows give the exact log-likelihood via change of variables. VAEs give a lower bound (the ELBO) and need importance sampling to estimate the true value. Diffusion gives a bound too, or an exact value through its probability-flow ODE, which is a continuous flow.",
    "In the harness loop around the model, as hard caps on iterations, tool calls, tokens and time or cost: never trust the model to stop on its own. Agents do get stuck repeating a failing call. On hitting a cap, return a graceful failure with the state so far, and log it as an eval signal.",
    "Grade the whole trajectory over many runs: success rate (and pass^k for reliability), whether each tool call was right (correct tool, valid arguments), steps, cost and latency, recovery after tool errors, and safety violations. Use a fixed set of scenarios with checkable end states in a sandbox, and keep full traces for error analysis.",
  ],
  "52": [
    "log p(x) = log E_q[p(x, z)/q(z|x)] ≥ E_q[log p(x, z) − log q(z|x)] (Jensen) = E_q[log p(x|z)] − KL(q(z|x)‖p(z)); the gap is KL(q(z|x)‖p(z|x)). Worked in full in week 47, problem 1.",
    "One step is x_t = √α_t·x_{t−1} + √(1 − α_t)·ε_t. Substitute recursively; independent Gaussian noises add in variance, giving x_t = √ᾱ_t·x₀ + √(1 − ᾱ_t)·ε. Worked in week 50, problem 1.",
    "L = −(1/N)·Σ_i log(exp(s(x_i, y_i)/τ)/Σ_j exp(s(x_i, y_j)/τ)): one positive and N − 1 in-batch negatives per anchor. It bounds I(X; Y) ≥ log N − L.",
    "log p(x) = log p_Z(f(x)) + Σ_k log|det J_{f_k}(h_{k−1})| for a stack f = f_K ∘ … ∘ f₁ with h₀ = x and h_k = f_k(h_{k−1}).",
    "Name the round and the specific failure (e.g. coding: slow on graph problems; ML design: no cost numbers), its root cause, and a concrete fix with a date (10 graph problems this week; a cost template in every design mock). Then re-test it in a mock.",
  ],
  "53": [
    "For fixed G, maximize p_data(x)·log D(x) + p_g(x)·log(1 − D(x)) pointwise; the derivative is zero at D∗(x) = p_data(x)/(p_data(x) + p_g(x)).",
    "With D∗ plugged in, V = 2·JS(p_data‖p_g) − log 4: the generator minimizes the Jensen–Shannon divergence, with minimum −log 4 at p_g = p_data.",
    "The generator sends many different z to the same few outputs (one mode, or cycling between modes): samples look fine but lack variety, because one sample that fools the current discriminator is enough. Remedies: minibatch discrimination, unrolled GANs, WGAN-GP, spectral norm, and checking diversity explicitly.",
    "BM25 (sparse, lexical) wins on exact terms: names, IDs, codes, rare words, out-of-domain text, and it needs no training. Dense retrieval wins on paraphrases and meaning (different words, same idea) and across languages. A hybrid of both with fusion is usually best.",
    "A way to merge ranked lists without comparing their scores: score(d) = Σ over lists of 1/(k + rank(d)), with k ≈ 60. Documents that rank high in several lists rise to the top; it is robust because it uses only ranks.",
  ],
  "54": [
    "s(x) = ∇_x log p(x) = ∇_x(−E(x) − log Z) = −∇_x E(x): log Z doesn't depend on x, so its gradient is 0.",
    "x_{k+1} = x_k + ε·∇_x log p(x_k) + √(2ε)·z_k with z_k ~ N(0, I). As ε → 0 and k → ∞, x_k is a sample from p; with a learned score, replace ∇log p by s_θ.",
    "Noise the data, x̃ = x + σε, and regress s_θ(x̃) onto ∇_x̃ log q(x̃|x) = −(x̃ − x)/σ² = −ε/σ. That is equivalent to score matching on the noised density (Vincent 2011).",
    "A layered proximity graph: upper layers are sparse with long links, the bottom layer has every point. Search starts at an entry point on the top layer, greedily moves to whichever neighbour is closest to the query until nothing improves, then drops a layer; on the bottom layer it keeps a candidate list of size ef for accuracy. About O(log n) hops.",
    "Accuracy, for memory and speed. Each vector is split into m sub-vectors and each is replaced by the index of its nearest centroid in a 256-entry codebook (1 byte), so a 768-dim float32 vector (3 KB) becomes m bytes. Distances become approximate and recall drops; re-rank the top candidates with the exact vectors.",
  ],
  "55": [
    "s(x_t, t) = ∇log q(x_t) ≈ −ε_θ(x_t, t)/√(1 − ᾱ_t): predicting the noise is predicting the negative score, up to the scale √(1 − ᾱ_t).",
    "x_t = (1 − t)·x₀ + t·x₁ with x₀ noise and x₁ data; the target velocity is x₁ − x₀; the loss is E‖v_θ(x_t, t) − (x₁ − x₀)‖².",
    "It learns a deterministic ODE whose paths are nearly straight, so a few Euler steps follow them accurately, no noise is injected per step, and any adaptive ODE solver works. Reflow or distillation straightens the paths further, toward one step. DDPM's ancestral sampler needs many small stochastic steps.",
    "FID: the Fréchet distance between Gaussian fits of Inception features of real and generated images. It mixes quality and diversity into one number, sees only what Inception features see, is biased at small sample sizes, and can't say which of fidelity or diversity is off (precision and recall can). Likelihood (bits per dimension) measures coverage of the data but can be good with poor samples and vice versa. Add human evaluation.",
    "It sends each request to the cheapest model likely to handle it: a small model first, escalating to a bigger one when its confidence (or a router or verifier score) is low. Easy traffic gets cheap and fast answers and hard requests keep their quality (FrugalGPT).",
  ],
  "56": [
    "Prior × likelihood has the same functional form as the prior, so the posterior stays in the prior's family and updating only changes its parameters: Beta–Bernoulli, Gamma–Poisson, Normal–Normal. Every exponential-family likelihood has a conjugate prior.",
    "m_N = β·S_N·Φᵀy with S_N = (αI + βΦᵀΦ)⁻¹, i.e. m_N = (ΦᵀΦ + (α/β)I)⁻¹Φᵀy: ridge regression with λ = α/β.",
    "The predictive variance is 1/β + φ(x)ᵀS_Nφ(x). Near the data, φ(x) points in directions the data pinned down, so the second term is small; far away φ(x) points in poorly constrained directions (and may grow), so the term grows and the bands widen. Only the noise term 1/β stays constant.",
    "In-batch negatives (the other items in the batch: cheap but skewed toward popular items, so apply the logQ correction), random negatives from the catalogue (easy), and hard negatives (items the current model scores high but the user didn't engage with, mined from the index). Mix them; the very hardest can be false negatives.",
    "One draw of each arm's parameter (e.g. its success rate) from that arm's current posterior; play the arm with the best draw. Each arm is played with the posterior probability that it is the best, so exploration fades naturally as the posteriors narrow.",
  ],
  "57": [
    "Mean K∗ᵀ(K + σ²I)⁻¹y; variance K∗∗ − K∗ᵀ(K + σ²I)⁻¹K∗.",
    "Cholesky of K + σ²I costs n³/3 and is numerically stable; two triangular solves give (K + σ²I)⁻¹y without forming the inverse, which costs more and loses accuracy when K is ill-conditioned. log|K| = 2·Σ log L_ii comes for free.",
    "How far apart two inputs can be and still have strongly correlated values. Small ℓ: wiggly functions and uncertainty that grows fast away from the data. Large ℓ: smooth, nearly linear functions. Fit it by maximizing the marginal likelihood.",
    "It checks the real goal, not a proxy: exact answers or unit tests that the policy can't see or change, run in a sandbox. It rejects malformed outputs, multiple answers and special-cased outputs. Attack it yourself and read the highest-reward samples, and keep hidden held-out tests to catch overfitting.",
    "The −½·log|K_y| term. Flexible kernels (short length scales) have large determinants because they spread probability over many possible datasets, which lowers the likelihood. The −½·yᵀK_y⁻¹y term rewards fitting the data.",
  ],
  "58": [
    "Detailed balance: π(x)·T(x→x') = π(x')·T(x'→x) for all x, x'. With A = min(1, π(x')q(x|x')/(π(x)q(x'|x))) both sides equal min(π(x)q(x'|x), π(x')q(x|x')), which is symmetric. Summing over x shows π is stationary.",
    "N_eff = N/(1 + 2·Σ_k ρ_k): the number of independent draws that would give the same variance of the mean as your N correlated ones. With ρ_k = 0.9^k it is N/19.",
    "A random-walk proposal has to shrink as the dimension d grows (step ∝ d^{−1/2}) to keep its acceptance rate, so mixing takes O(d) steps. HMC uses gradients and momentum to travel far along the target's contours in one proposal while still being accepted; its cost per independent sample grows only about as d^{1/4}.",
    "Treat every tool output and retrieved document as data, never as instructions, and mark it clearly in the prompt. Give the agent the fewest tools and least privilege (read-only where possible), ask a human to confirm sensitive actions (sending, paying, deleting), restrict where data can go (no arbitrary URLs), and filter inputs and outputs. Test with injection evals.",
    "Thank them and show enthusiasm; say you have a competing offer and give the real facts (level, base, equity, deadline) without bluffing; ask what flexibility they have on each component; name a specific number with a reason; don't accept on the call: ask for it in writing and time to decide. Stay warm: the recruiter is your advocate.",
  ],
  "59": [
    "q_j∗(z_j) ∝ exp(E_{q_{−j}}[log p(x, z)]). With the other factors fixed, the ELBO as a function of q_j is −KL(q_j‖q̃_j) + const, maximized at q_j = q̃_j. Cycling through j never lowers the ELBO.",
    "KL(q‖p) = E_q[log q − log p] puts a huge cost on q having mass where p ≈ 0 and none on q missing part of p. A factorized q can't represent correlations, so it shrinks to fit inside p: the variance it reports is the conditional variance 1/Λ_jj, smaller than the marginal.",
    "VI: large data or models, when speed matters (optimization, minibatches, GPUs, amortization) and an approximate posterior is acceptable. MCMC: when the uncertainty itself must be accurate (small to medium models, scientific inference) and you can afford the compute and the convergence checks.",
    "Send a small share of traffic (1–5%) to the new model, compare its metrics (errors, latency, quality and business metrics) with the current model in real time, and widen the share step by step if it's healthy or roll back automatically if not. It limits the damage of a bad release.",
    "Compare recent inputs (and predictions) with a reference window, feature by feature: population stability index or KL/JS on binned features, the KS test on continuous ones, embedding distances or a classifier that tries to tell old from new for text and images. Alert on thresholds, and track label-based quality once labels arrive.",
  ],
  "60": [
    "Training targets and test values are jointly Gaussian; conditioning on the observed y gives f∗|y ~ N(K∗ᵀ(K + σ²I)⁻¹y, K∗∗ − K∗ᵀ(K + σ²I)⁻¹K∗). Worked in week 57, problem 1.",
    "Its transition satisfies detailed balance with respect to π, so π is stationary. If the chain is also irreducible and aperiodic (the proposal can reach everywhere and sometimes stays put), it converges to π from any start.",
    "For a model p(y|X, w) and prior p(w): ELBO(q) = E_{q(w)}[log p(y|X, w)] − KL(q(w)‖p(w)) ≤ log p(y|X). Maximize it over q, e.g. q = N(μ, diag σ²) with the reparameterization trick.",
    "Name the weakest round with evidence (mock scores, feedback), the pattern behind it (e.g. not driving the ML-design round with numbers), what you changed, and how you'll keep it in practice.",
    "One specific, falsifiable question that follows from your flagship's results or limits (e.g. 'Does the transfer we saw at 0.5B hold at 3B, and is it the format reward or the curriculum?'), with the first experiment and the compute it needs.",
  ],
  "61": [
    "Trained only on the expert's states, the policy makes a small mistake, lands in states the expert never visited where its mistakes are bigger, and drifts further. With per-step error ε over horizon T the total cost grows like O(εT²), not O(εT).",
    "It runs the current policy, has the expert label the states the policy actually visits, adds them to all the data so far and retrains. Training data then comes from the learner's own state distribution, giving O(εT).",
    "J(θ) = E_{τ~p_θ(τ)}[Σ_t γ^t r(s_t, a_t)] with p_θ(τ) = p(s₀)·Π_t π_θ(a_t|s_t)·P(s_{t+1}|s_t, a_t).",
    "On-policy: learns only from data collected by the current policy and needs fresh data after each update (REINFORCE, PPO). Off-policy: learns about one policy from data collected by any other (old policies, a replay buffer, other agents): Q-learning, DQN, SAC.",
    "Model-based RL needs far fewer environment interactions (learn the dynamics, then plan or imagine data), but model errors bias the result and compound over the horizon. Model-free needs many more interactions but has no model bias and usually ends up with better final performance.",
  ],
  "62": [
    "Using |max_a f − max_a g| ≤ max_a |f − g|: |(BV)(s) − (BV')(s)| ≤ γ·max_a Σ_{s'} P(s'|s, a)·|V(s') − V'(s')| ≤ γ‖V − V'‖_∞. So ‖BV − BV'‖_∞ ≤ γ‖V − V'‖_∞, and Banach's theorem gives a unique fixed point that value iteration converges to.",
    "The TD target r + γ·max Q(s', a') comes from the same network being updated, so every update moves its own target and training can oscillate or diverge. A target network, a copy refreshed every C steps or by Polyak averaging, holds the target still, so each stretch of training is an ordinary regression.",
    "The max of noisy estimates is biased upward: E[max] ≥ max E. Double DQN picks the action with the online network and scores it with the target network, r + γ·Q_target(s', argmax_a Q_online(s', a)), so the selection and evaluation errors are less correlated.",
    "Consecutive transitions are strongly correlated and their distribution keeps shifting, which breaks SGD's i.i.d. assumption and causes forgetting. Random minibatches from a large buffer decorrelate them and reuse each transition many times.",
    "Lower variance: the critic supplies a baseline and advantage (Q − V, or the TD error) in place of the full Monte Carlo return, and bootstrapping allows an update every step instead of at the end of an episode. The price is some bias from an imperfect critic.",
  ],
  "63": [
    "F = E_{s, a~π}[∇log π_θ(a|s)·∇log π_θ(a|s)ᵀ], the Hessian of KL(π_θ‖π_{θ+Δ}) at Δ = 0. The natural gradient F⁻¹g is the steepest-ascent direction when step size is measured in KL rather than in parameter distance.",
    "The importance-weighted surrogate is only accurate near the current policy. Keeping E[KL(π_old‖π_new)] ≤ δ keeps each update in the region where the surrogate can be trusted, giving approximately monotonic improvement; the trust region is in distribution space, so it doesn't depend on how the policy is parameterized.",
    "Cross-entropy method: sample N action sequences from a Gaussian, roll each out in the learned model, keep the top k by predicted return (the elites), refit the Gaussian's mean and variance to them, repeat a few times, then execute the first action of the mean. With MPC, replan at every step.",
    "Each predicted step feeds the next, so small one-step errors accumulate, and the planner seeks out states where the model is wrong; error grows roughly exponentially with horizon. MPC replans from the real observed state every step and executes only the first action, so errors never build up beyond one step of reality.",
    "Linear dynamics x_{t+1} = Ax_t + Bu_t (plus Gaussian noise), a quadratic cost xᵀQx + uᵀRu with Q ⪰ 0 and R ≻ 0, and known A and B. Then the optimal control is linear feedback u = −Kx from the Riccati equation; iLQR applies this to local linearizations of nonlinear systems.",
  ],
  "64": [
    "Hoeffding: P(μ > μ̂ + u) ≤ e^{−2nu²}. Setting it to t^{−4} gives u = √(2 ln t/n), and UCB1 plays the arm with the largest μ̂ + √(2 ln t/n).",
    "There is no new data: the agent can't try actions missing from the dataset, so errors in Q for those actions are never corrected, and the max in the Bellman target actively picks them. The shift between the data's policy and the learned one, plus bootstrapping, compounds these errors.",
    "It pushes Q down on actions the policy might pick (a soft maximum over all actions, log Σ exp Q) and up on actions in the dataset. Unseen actions get underestimated, the learned Q lower-bounds the true value, and the policy stays near the data.",
    "Regret after T rounds = T·μ∗ − E[Σ_t μ_{a_t}]: the expected reward lost compared with always playing the best arm. UCB and Thompson sampling get O(log T), so the fraction of bad pulls goes to 0.",
    "Pseudo-counts from a density model (Bellemare et al. 2016), counts of hashed features (SimHash), or prediction error as novelty: RND (error predicting a fixed random network's output) or ICM (forward-model error in a learned feature space). Novel states get the bigger bonus.",
  ],
  "65": [
    "Q(s, a) = r(s, a) + γ·E_{s'}[V(s')], with V(s) = E_{a~π}[Q(s, a) − α·log π(a|s)] = α·log Σ_a exp(Q(s, a)/α) for the optimal π.",
    "π∗(a|s) = exp((Q(s, a) − V(s))/α) ∝ exp(Q(s, a)/α): a softmax (Boltzmann) policy over the soft Q-values.",
    "−β·KL(π‖π_ref) = β·H(π) + β·E_π[log π_ref], so max E[r] − β·KL(π‖π_ref) is max-entropy RL with reward r + β·log π_ref and temperature β. Its solution is π ∝ π_ref·exp(r/β); with a uniform π_ref it is exactly standard max-ent RL.",
    "A reward function under which the expert's demonstrated behaviour is (near-)optimal. The problem is ill-posed (many rewards, including 0, explain the same behaviour), so methods add assumptions: max-margin, or max-entropy IRL, which models the expert as Boltzmann-rational. A recovered reward transfers to new dynamics better than a cloned policy.",
    "α weights the entropy bonus, trading reward against randomness. Large α gives a more random, exploring policy; small α a nearly greedy one. SAC usually tunes α automatically to hold the entropy near a target (e.g. −|A|).",
  ],
  "66": [
    "|(BV)(s) − (BV')(s)| ≤ γ·max_a Σ_{s'} P(s'|s, a)·|V(s') − V'(s')| ≤ γ‖V − V'‖_∞, using |max f − max g| ≤ max |f − g|. So B is a γ-contraction in the sup norm. Worked in week 62, problem 1.",
    "Hoeffding: P(μ > μ̂ + u) ≤ e^{−2nu²}; set it to t^{−4} ⇒ u = √(2 ln t/n). Worked in week 64, problem 1.",
    "High Q-values on actions the dataset doesn't contain: α·(E_s[log Σ_a exp Q(s, a)] − E_{(s,a)~D}[Q(s, a)]).",
    "Q(s, a) = r + γ·E_{s'}[α·log Σ_{a'} exp(Q(s', a')/α)].",
    "Small mistakes lead to unfamiliar states where mistakes are bigger, so cost grows as O(εT²). DAgger fixes it by labelling the learner's own states.",
  ],
  "67": [
    "For n independent variables in [a, b]: P(|X̄ − μ| ≥ t) ≤ 2·exp(−2nt²/(b − a)²).",
    "The union bound over M hypotheses is useless when M is infinite. But on n points a class can produce only m_H(n) distinct labelings, and Sauer's lemma makes that polynomial, about n^{d_VC}, when the VC dimension is finite. Using m_H in place of M gives a finite, meaningful bound.",
    "3: any 3 non-collinear points can be shattered by a line, and no 4 can (the XOR labeling, or a point inside the triangle of the other three). In d dimensions it is d + 1.",
    "Networks' VC dimension is roughly their parameter count, far above the number of training examples, so the bound exceeds 1, yet they generalize. It is a worst case over all distributions and every function in the class, ignoring that SGD finds particular simple solutions and that real data has structure.",
    "E[(y − f̂(x))²] = (E[f̂(x)] − f(x))² + Var(f̂(x)) + σ²: bias² + variance + irreducible noise, with expectations over training sets and noise.",
  ],
  "68": [
    "How well the class can fit random ±1 labels on your sample: R̂ = E_σ[sup_f (1/n)·Σ_i σ_i f(x_i)]. A class that can correlate with pure noise can overfit; low Rademacher complexity means a small generalization gap.",
    "It is data-dependent: computed on your actual sample rather than the worst case over all point sets, and it sees scale (weight norms, margins) that VC counting ignores. Large-margin or low-norm classes can have low Rademacher complexity even when their VC dimension is huge.",
    "If changing any one of n independent inputs changes a function by at most c_i (bounded differences), then the function concentrates around its mean: P(f − E f ≥ t) ≤ exp(−2t²/Σ c_i²). Hoeffding is the special case of a mean.",
    "When networks are very wide (in the NTK parameterization) the weights barely move in training, so the network acts like its first-order Taylor expansion around initialization: a linear model on the features ∇_θ f(x; θ₀). Gradient-descent training is then kernel regression with the fixed kernel K(x, x') = ∇f(x)·∇f(x'), with no feature learning.",
    "Implicit regularization by SGD: among the many solutions that fit the training data, gradient descent finds low-norm, max-margin or flat ones (min-norm for least squares, max-margin for separable logistic regression), and those generalize. Double descent and bounds based on the solution's norm (not the parameter count) point the same way.",
  ],
  "69": [
    "If x is a local minimum and f(y) < f(x), the points x + t(y − x) for small t > 0 have f ≤ (1 − t)f(x) + t·f(y) < f(x) and are arbitrarily close to x, a contradiction. So no point is better: local means global.",
    "A twice-differentiable f on a convex domain is convex iff its Hessian is positive semidefinite everywhere, ∇²f(x) ⪰ 0.",
    "Yes: its Hessian diag(p) − ppᵀ is PSD (vᵀHv = Var_p(v) ≥ 0). So softmax cross-entropy, logsumexp(z) − z_y, is convex in the logits, and with linear logits (softmax or logistic regression) the loss has no bad local minima: gradient methods reach the global optimum.",
    "Sort v descending into u; find the largest k with u_k − (Σ_{j≤k} u_j − 1)/k > 0; set θ = (Σ_{j≤k} u_j − 1)/k and x_i = max(v_i − θ, 0). O(n log n).",
    "A linear objective with linear equality and inequality constraints on continuous variables: min cᵀx s.t. Ax ≤ b (or Ax = b, x ≥ 0). The feasible set is a polyhedron and an optimum, if one exists, is at a vertex.",
  ],
  "70": [
    "Weak duality: the dual optimum d∗ ≤ the primal optimum p∗, always, because every dual-feasible point gives a lower bound. Strong duality: d∗ = p∗, which holds for convex problems under a constraint qualification such as Slater's (a strictly feasible point exists) and for every feasible LP.",
    "Primal feasibility (g_i(x) ≤ 0, h_j(x) = 0); dual feasibility (λ_i ≥ 0); complementary slackness (λ_i·g_i(x) = 0); stationarity (∇f + Σλ_i∇g_i + Σν_j∇h_j = 0).",
    "Near the optimum f is almost exactly its second-order Taylor model, and a Newton step minimizes that model. With a Lipschitz Hessian (constant L) and strong convexity μ, the error obeys ‖x_{k+1} − x∗‖ ≤ (L/(2μ))·‖x_k − x∗‖², so the number of correct digits doubles each step.",
    "It replaces constraints g_i(x) ≤ 0 with the penalty −(1/t)·Σ log(−g_i(x)), which is infinite at the boundary, so unconstrained Newton steps stay strictly feasible. As t grows the solution follows the central path to the constrained optimum, with duality gap m/t.",
    "Complementary slackness: α_i·[y_i(wᵀx_i + b) − 1] = 0. Points strictly outside the margin have α_i = 0 and drop out of w = Σα_i y_i x_i; only points on the margin (or inside it, with a soft margin) have α_i > 0. Those are the support vectors.",
  ],
  "71": [
    "A source with entropy H bits per symbol can be compressed losslessly to about H bits per symbol on average, and no further: every uniquely decodable code has average length ≥ H, and Huffman or arithmetic coding gets within one bit (per symbol for Huffman, per message for arithmetic coding).",
    "C = 1 − H₂(f) bits per use, with H₂(f) = −f·log₂ f − (1 − f)·log₂(1 − f). At f = 0.1, C ≈ 0.531.",
    "It turns any model's probabilities into a code of length about −log₂ q(message) + 2 bits: the model's cross-entropy plus a small overhead per message, not per symbol as with Huffman. So the code is exactly as good as the model, and a better LM is directly a better compressor.",
    "I(X; Y) = H(X) − H(X|Y) = KL(p(x, y)‖p(x)p(y)): how many bits knowing Y saves you about X. It is symmetric, ≥ 0, and 0 exactly when X and Y are independent.",
    "4 data bits plus 3 parity bits, each parity bit checking a different subset of the 7 positions. The receiver recomputes the 3 checks; the 3-bit result (the syndrome) is the binary position, 1–7, of the flipped bit, or 0 for no error, so it flips that bit back. Any single error per block is corrected.",
  ],
  "72": [
    "(1) Hoeffding for one hypothesis. (2) Union bound over M hypotheses: 2M·e^{−2ε²N}. (3) A ghost sample (symmetrization) replaces M with the growth function m_H(2N). (4) Sauer's lemma: m_H(N) ≤ N^{d_VC} + 1. Result: P(|E_in − E_out| > ε) ≤ 4m_H(2N)·e^{−ε²N/8}, so E_out ≤ E_in + √((8/N)·ln(4m_H(2N)/δ)).",
    "R̂(F) = E_σ[sup_{f∈F} (1/n)·Σ_i σ_i f(x_i)] with random signs σ_i: how well the class correlates with noise on your sample. The generalization gap is at most 2R_n(F) + O(√(log(1/δ)/n)).",
    "For min cᵀx s.t. Ax = b, x ≥ 0: L = cᵀx + νᵀ(b − Ax) − λᵀx; its minimum over x is finite only when c − Aᵀν − λ = 0 with λ ≥ 0. Dual: max bᵀν s.t. Aᵀν ≤ c. Worked in week 70, problem 1.",
    "C = 1 − H₂(f) bits per use (≈ 0.531 at f = 0.1). Worked in week 71, problem 2.",
    "Many pieces are convex (the last layer on fixed features is logistic regression; near a minimum the loss is locally convex, so condition numbers and momentum behave as convex theory predicts), and many tools come from it: step-size rules and convergence rates, Lagrangians and KKT for constrained problems such as the KL-regularized RLHF objective, SVMs and LPs.",
  ],
  "73": [
    "It turns the continuous ODE x' = Ax + Bu into a recurrence x_k = Āx_{k−1} + B̄u_k over sampled inputs with step Δ; zero-order hold gives Ā = exp(ΔA), B̄ = (ΔA)⁻¹(exp(ΔA) − I)·ΔB. Δ works like a timescale: how much each input counts versus how long the state remembers.",
    "With fixed, input-independent Ā, B̄, C, unrolling gives y_k = Σ_j CĀ^{k−j}B̄·u_j: a convolution of u with the kernel (CB̄, CĀB̄, CĀ²B̄, …), computed once and applied with an FFT in O(L log L) during training.",
    "Mamba makes Δ, B and C functions of the current input, so each token decides what to write and what to forget (like gating): skip filler, keep keys. But the parameters now change over time, so there is no single kernel and no convolution; Mamba uses a hardware-aware parallel scan over the recurrence instead.",
    "For h_t = a_t·h_{t−1} + b_t, combining steps as (a, b) then (a', b') = (a·a', a'·b + b') is associative, so prefixes can be computed in a tree: an up-sweep combines pairs, then pairs of pairs (log L levels), and a down-sweep hands each position its prefix. O(L) work in O(log L) parallel depth.",
    "Attention: each new token reads the KV cache of all T previous tokens, so memory O(T·d) per layer that grows with context and compute O(T·d) per token. SSM: a fixed-size state, O(1) memory and compute per token at any context length, but history must be compressed into that state, so exact recall over long contexts is harder.",
  ],
  "74": [
    "Asymmetry: a predictor head on the online branch, stop-gradient into the target branch, and target weights that are a slow EMA of the online weights. Because the target moves slowly, the online network can't drag both branches to a constant together; analyses show the predictor plus EMA dynamics avoid the trivial solution.",
    "For N images and 2N augmented views, for a positive pair (i, j): ℓ_{i,j} = −log(exp(sim(z_i, z_j)/τ)/Σ_{k≠i} exp(sim(z_i, z_k)/τ)) with sim the cosine similarity, averaged over all 2N positives (both orders).",
    "Images are very redundant: with few patches masked, the gaps can be filled by interpolating neighbours. Masking 75% forces an understanding of the whole object, and since the encoder only sees the visible patches, pretraining is about 3× cheaper.",
    "Freeze the pretrained encoder and train only a linear classifier on its features. It measures how directly usable (linearly separable) the representation is, without fine-tuning effects mixed in: a cheap, standard way to compare self-supervised methods.",
    "Contrastive (SimCLR, CLIP, DINO): features that are linearly separable out of the box (strong linear probe and retrieval), but it depends on augmentations, negatives and big batches. Masked modeling (MAE, BERT): simpler and scales well with no negatives, but its features are best after fine-tuning (weaker linear probe).",
  ],
  "75": [
    "H' = σ(D̃^{−1/2}·Ã·D̃^{−1/2}·H·W) with Ã = A + I and D̃ the degree matrix of Ã.",
    "Nodes have no natural order: the same graph can be listed in any order, and the output must not depend on that arbitrary choice. Sum, mean and max over neighbours give the same result in any order, which makes each layer permutation-equivariant.",
    "At most as powerful as the 1-Weisfeiler–Lehman isomorphism test: if 1-WL can't tell two graphs apart (e.g. two triangles vs one 6-cycle, both 2-regular), no message-passing GNN can. GIN (sum aggregation plus an MLP) reaches that bound; going beyond needs higher-order or positional features.",
    "The Google matrix G = βM + ((1 − β)/N)·11ᵀ, with M the column-stochastic link matrix (M_ij = 1/outdeg(j) if j links to i). PageRank is its eigenvector with eigenvalue 1: the random surfer's stationary distribution.",
    "Repeated neighbour averaging acts like diffusion, a low-pass filter: after many layers all nodes in a connected component converge to nearly the same vector, become indistinguishable, and accuracy drops. Remedies: fewer layers, residual or jumping-knowledge connections, normalization such as PairNorm.",
  ],
  "76": [
    "Lagrangian ½‖w‖² − Σα_i[y_i(wᵀx_i + b) − 1]. ∂/∂w = 0 ⇒ w = Σα_i y_i x_i; ∂/∂b = 0 ⇒ Σα_i y_i = 0. Dual: max Σα_i − ½·ΣΣ α_iα_j y_i y_j x_iᵀx_j s.t. α_i ≥ 0 (and ≤ C with a soft margin), Σα_i y_i = 0.",
    "Complementary slackness forces α_i = 0 for every point strictly beyond the margin, and w = Σα_i y_i x_i, b and every prediction use only the points with α_i > 0. Moving or deleting a non-support point, as long as it stays outside the margin, changes nothing.",
    "GDA. It models p(x|y) as Gaussians with a shared covariance, which implies a logistic posterior. If that holds, GDA needs less data; if not (non-Gaussian features), logistic regression, which assumes only the logistic form of p(y|x), is more robust.",
    "The covariance matrix of the centred data, S = (1/n)·XᵀX: its top eigenvectors are the principal directions and its eigenvalues the variances along them (equivalently, the right singular vectors of X).",
    "E-step: r_ik = π_k·N(x_i; μ_k, Σ_k)/Σ_j π_j·N(x_i; μ_j, Σ_j). M-step: N_k = Σ_i r_ik, π_k = N_k/n, μ_k = Σ_i r_ik x_i/N_k, Σ_k = Σ_i r_ik(x_i − μ_k)(x_i − μ_k)ᵀ/N_k.",
  ],
  "77": [
    "For symmetric A: (1) every eigenvalue > 0; (2) every leading principal minor > 0 (Sylvester's criterion); (3) Cholesky A = LLᵀ succeeds with positive pivots. And by definition, xᵀAx > 0 for every x ≠ 0.",
    "Repeat x ← Ax/‖Ax‖. In the eigenbasis A^k x₀ = Σ c_i λ_i^k v_i, which the largest |λ₁| term dominates, so x → v₁ at rate |λ₂/λ₁|^k (needs c₁ ≠ 0 and a gap). The Rayleigh quotient xᵀAx/xᵀx gives λ₁.",
    "It packs all the moments (E[X^n] is the nth derivative of M at 0), identifies a distribution when it exists near 0, turns sums of independent variables into products (M_{X+Y} = M_X·M_Y), and gives Chernoff bounds, P(X ≥ a) ≤ e^{−ta}·M(t). It's used to prove the CLT and to find distributions of sums.",
    "Y | X = x ~ N(μ_Y + ρ·(σ_Y/σ_X)·(x − μ_X), (1 − ρ²)·σ_Y²).",
    "Exponential(λ) is Gamma(1, λ), and a sum of k independent Exponential(λ) is Gamma(k, λ) (Erlang): the waiting time until the kth event of a Poisson process. Gamma(α, λ) has mean α/λ and variance α/λ².",
  ],
  "78": [
    "p = softmax(z), L = −log p_y = −z_y + log Σ_j e^{z_j}. ∂L/∂z_i = −1[i = y] + e^{z_i}/Σ_j e^{z_j} = p_i − 1[i = y].",
    "π∗ ∝ π_ref·exp(r/β) ⇒ r = β·log(π∗/π_ref) + β·log Z. Put it into Bradley–Terry, where Z cancels, and swap π∗ for π_θ: L = −log σ(β·log(π_θ(y_w|x)/π_ref(y_w|x)) − β·log(π_θ(y_l|x)/π_ref(y_l|x))).",
    "log p(x) ≥ E_q[log p(x|z)] − KL(q(z|x)‖p(z)) by Jensen; the gap is KL(q(z|x)‖p(z|x)).",
    "‖BV − BV'‖_∞ ≤ γ‖V − V'‖_∞, using |max f − max g| ≤ max |f − g|; then Banach's fixed-point theorem.",
    "w = Σα_i y_i x_i and Σα_i y_i = 0 from the Lagrangian; dual: max Σα_i − ½·ΣΣ α_iα_j y_i y_j x_iᵀx_j s.t. α_i ≥ 0.",
  ],
};

PLAN.flagshipPlans = [
  {
    "spike": "Post-training/RL",
    "q": "Does GRPO training on Countdown improve accuracy on arithmetic tasks the model never trained on, and which part of the reward drives the transfer?",
    "hyp": "Write yours before the first run. Example: GRPO raises Countdown accuracy by 20+ points but transfers at most about 5 points to unseen arithmetic, and most of the transfer disappears without the format reward.",
    "setup": "Qwen2.5-0.5B-Instruct with LoRA (r = 64 on all linear layers). Train on Countdown with 3–4 numbers; hold out 500 Countdown problems. Out-of-distribution sets, 500 items each: Countdown with 5–6 numbers, multi-digit multiplication, and a GSM8K test sample. Starting values: group size 8, 300 steps, KL β = 0.04, completions up to 512 tokens, reward = 1 for a correct answer + 0.1 for the format.",
    "base": "(1) The base model with the same prompt. (2) SFT on the same number of correct Countdown solutions sampled from the base model (rejection sampling). The SFT control answers 'is it RL, or just training on the task?'",
    "main": "GRPO vs both baselines on the in-distribution test and all three out-of-distribution sets.",
    "abl": [
      "Correctness reward only vs correctness + format reward (is the transfer just the format?).",
      "KL β = 0 vs 0.04 (how far does the policy need to drift?).",
      "GRPO vs Dr. GRPO normalization (does the length bias explain longer answers and the transfer?)."
    ],
    "metric": "Greedy pass@1 and pass@8 per eval set; response length, KL to the reference and reward curves during training.",
    "seeds": "3 seeds per condition. Paired bootstrap over items for each comparison, Holm correction across the out-of-distribution sets.",
    "compute": "6 conditions × 3 seeds = 18 runs. Time a 20-step pilot and multiply: at about 1.5 h per run that is about 27 GPU-hours. Fits 12 GB with bf16 weights (1 GB), LoRA, the reference = adapters switched off, gradient checkpointing, and generating the group in micro-batches.",
    "success": "A transfer effect whose 95% interval excludes 0 on at least one out-of-distribution set, or a clean null with a tight interval. Either is a result; add one mechanistic hint (length, self-checking in the reasoning).",
    "plots": "Reward, length and KL curves; accuracy per eval set with intervals; an ablation table.",
    "v": [
      "ZMO5tv30ri8",
      "237Hf7Q3lgg",
      "eoquuWALXKA"
    ],
    "r": [
      {
        "t": "TinyZero: R1-Zero-style RL on Countdown (code)",
        "u": "https://github.com/Jiayi-Pan/TinyZero"
      },
      {
        "t": "Countdown-Tasks-3to4 dataset",
        "u": "https://huggingface.co/datasets/Jiayi-Pan/Countdown-Tasks-3to4"
      },
      {
        "t": "Understanding R1-Zero-like training (Dr. GRPO), Liu et al. 2025",
        "u": "https://arxiv.org/abs/2503.20783"
      }
    ]
  },
  {
    "spike": "Pretraining",
    "q": "Does Muon's advantage over a tuned AdamW hold, grow or shrink as GPT models grow from 5M to 150M parameters at compute-optimal token counts?",
    "hyp": "Example: Muon is a roughly constant compute multiplier (published claims are 1.3–2×): the two loss-vs-compute lines are parallel, with an offset, rather than having different slopes.",
    "setup": "A nanoGPT-style GPT on FineWeb-Edu with the GPT-2 tokenizer and context 1024. Six sizes: 5M, 10M, 20M, 40M, 80M, 150M non-embedding parameters, each trained for 20 tokens per parameter (150M sees 3B tokens). Same data order, eval shard and seeds for both optimizers.",
    "base": "AdamW tuned at every size: learning-rate sweep in factors of 2, β₂ = 0.95, weight decay 0.1, warmup then cosine decay to 10%. First reproduce a known reference curve (llm.c or modded-nanogpt GPT-2 124M on FineWeb over its first 1–2B tokens) to within about 0.02 loss.",
    "main": "Muon (Newton–Schulz orthogonalization, 5 steps, Nesterov momentum 0.95) on the 2-D hidden weight matrices, AdamW on embeddings, the output head, norms and biases; its learning rate swept per size the same way.",
    "abl": [
      "Orthogonalization off (plain SGD with momentum on the same matrices): is orthogonalization what matters?",
      "With vs without weight decay and update-RMS matching (Moonlight's 0.2·√max(m, n) scale): does the advantage at larger sizes depend on it?",
      "At 20M: 20 vs 80 tokens per parameter: does the gap survive over-training?"
    ],
    "metric": "Final validation loss on a fixed held-out shard. Fit L(C) = E + A·C^(−α) per optimizer and report the compute multiplier at equal loss; HellaSwag at 150M as a sanity check.",
    "seeds": "3 seeds at ≤ 20M to measure seed noise (expect about 0.005–0.01 loss), 1–2 at larger sizes. Bootstrap intervals on the fitted exponent and the multiplier.",
    "compute": "C = 6ND = 120N² per run: 2.7e18 FLOPs at 150M, about 3.7e18 for all six sizes, about 1e19 with both optimizers, sweeps and seeds. Run ≤ 40M on the 12 GB GPU; rent an H100 for 80M and 150M (about 10–20 GPU-hours, since small models reach low MFU).",
    "success": "A multiplier with an interval at every size, and an interval on the difference in exponents: 'parallel', 'converging' or 'diverging', settled either way.",
    "plots": "Loss vs compute (log-log) for both optimizers with fitted lines; the multiplier vs model size; learning-rate sweep curves.",
    "v": [
      "bO5nvE289ec",
      "PZXN7jm9IC0",
      "6Q-ESEmDf4Q"
    ],
    "r": [
      {
        "t": "Muon: an optimizer for hidden layers (Keller Jordan)",
        "u": "https://kellerjordan.github.io/posts/muon/"
      },
      {
        "t": "Muon is Scalable for LLM Training (Moonlight), 2025",
        "u": "https://arxiv.org/abs/2502.16982"
      },
      {
        "t": "modded-nanogpt (speedrun code with Muon)",
        "u": "https://github.com/KellerJordan/modded-nanogpt"
      }
    ]
  },
  {
    "spike": "Inference/GPU",
    "q": "How close to the memory-bandwidth roofline can a fused residual-add + RMSNorm (forward and backward) in Triton get, across hidden sizes 1K–8K, compared with eager PyTorch and torch.compile?",
    "hyp": "Example: eager makes 4–5 passes over HBM and the fused kernel 2, so it is 2–3× faster than eager, close to torch.compile in the forward pass, and faster in the backward pass by fusing the dγ reduction.",
    "setup": "Shapes (tokens × hidden): 4096–32768 × {1024, 2048, 4096, 8192}, in bf16 and fp32. One GPU; record its model, clocks and driver.",
    "base": "PyTorch eager (x + r, then RMSNorm), torch.compile (mode = max-autotune), and an existing fused kernel (Liger-Kernel's RMSNorm) if it runs on your GPU.",
    "main": "A Triton forward kernel (one program per row, fp32 accumulation, writes the output and the new residual) and a backward kernel (dx per row, partial dγ per block, then a reduction). Tests against PyTorch in fp32 and bf16 with per-dtype tolerances, and a float64 gradient check on small shapes.",
    "abl": [
      "RMSNorm alone without fusing the residual add: what does the fusion itself buy?",
      "dγ reduction by atomics vs two-stage partial sums.",
      "Autotuning off vs on (block size, num_warps)."
    ],
    "metric": "Achieved bandwidth (bytes moved ÷ time) as % of peak; latency with `triton.testing.do_bench` (median of 100 runs after warmup); end-to-end tokens/s in a small Llama training step; error vs a float64 reference.",
    "seeds": "Timing noise instead of seeds: median and interquartile range over 3 separate process launches.",
    "compute": "Hours, not days, on the 12 GB GPU.",
    "success": "≥ 80% of peak bandwidth for hidden ≥ 2048, correct within tolerance, and an upstream PR opened (a kernel improvement, a benchmark or docs for a kernel library or an inference engine) with your benchmark attached.",
    "plots": "A roofline plot with each kernel as a point; bandwidth vs hidden size per implementation; a forward/backward time breakdown.",
    "v": [
      "DdTsX6DQk24",
      "gWble4FreV4",
      "IrkNZG8MJ64"
    ],
    "r": [
      {
        "t": "Triton tutorial: layer normalization (forward and backward)",
        "u": "https://triton-lang.org/main/getting-started/tutorials/05-layer-norm.html"
      },
      {
        "t": "Liger Kernel: efficient Triton kernels for LLM training, 2024",
        "u": "https://arxiv.org/abs/2410.10989"
      }
    ]
  },
  {
    "spike": "Interp",
    "q": "Which sparse-autoencoder features does GRPO fine-tuning change, and are they related to the behaviours RL rewarded (format, self-checking, arithmetic)?",
    "hyp": "Example: most features survive (high decoder cosine); a small set (< 5%) changes firing frequency a lot, concentrated in later layers and tied to format and self-verification.",
    "setup": "Qwen2.5-0.5B (d_model 896, 24 layers) before and after GRPO, ideally your own RL flagship's checkpoint. Residual stream at a middle layer (12) and a late layer (20). A TopK SAE (k = 32, 16× expansion = 14,336 latents) trained on about 50M tokens of base-model activations streamed from a mix of web text and Countdown prompts and completions.",
    "base": "Noise floor: the differences between two base-model SAEs trained with different seeds. Control: an SFT checkpoint trained on the same data (is a change RL-specific?).",
    "main": "(a) Run the base SAE on the GRPO model's activations: reconstruction (fraction of variance unexplained) and per-feature changes in firing frequency and mean activation. (b) Fine-tune the SAE briefly on GRPO activations and compare decoder directions feature by feature (cosine).",
    "abl": [
      "Middle vs late layer.",
      "SAE width 8× vs 16×.",
      "Diffing on Countdown text vs general web text."
    ],
    "metric": "FVU, dead-latent fraction, log frequency ratio and decoder cosine per feature; for the top changed features, the causal effect of ablating or steering them on Countdown accuracy and response length, with intervals over prompts.",
    "seeds": "2 SAE seeds per model (the noise floor); 500 prompts for each causal test.",
    "compute": "Generating activations dominates: 2 × 0.5e9 × 5e7 ≈ 5e16 FLOPs, about an hour on the 12 GB GPU. Stream them instead of storing (50M tokens × 896 × 2 bytes would be about 90 GB). The SAE itself has about 26M parameters and trains quickly.",
    "success": "A ranked list of changed features beyond the seed noise floor, with causal evidence for a few; or a clear finding that RL changes very few features. Both are interesting.",
    "plots": "Frequency before vs after (log-log scatter, changed features highlighted); decoder cosine histogram vs the noise floor; top-activating examples for the top changed features; ablation effects with intervals.",
    "v": [
      "Tgq7E4YcPKQ",
      "R3nbXgMnVqQ"
    ],
    "r": [
      {
        "t": "Towards Monosemanticity (Anthropic, 2023)",
        "u": "https://transformer-circuits.pub/2023/monosemantic-features"
      },
      {
        "t": "Scaling and evaluating sparse autoencoders (TopK SAEs), Gao et al. 2024",
        "u": "https://arxiv.org/abs/2406.04093"
      },
      {
        "t": "Sparse crosscoders for cross-layer features and model diffing (Anthropic, 2024)",
        "u": "https://transformer-circuits.pub/2024/crosscoders/index.html"
      }
    ]
  }
];
