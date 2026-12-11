# M1 W3: probability -> losses

On paper first: Gaussian MLE -> MSE, Bernoulli MLE -> BCE, categorical MLE -> softmax CE,
and **dCE/dlogits = softmax(logits) - onehot(target)** (divided by B for a mean).

Implement `losses.py`, run `pytest -q`. The tests include logits around 1e4: a naive softmax
returns NaN there, yours must not. Then train softmax regression on digits/MNIST (> 90% test acc).

Requirements: `numpy`, `pytest` (optional: `scikit-learn` for the digits dataset).
