# M1 W2: linear regression, every component

Derive first (on paper, with shapes): dL/dw = (2/N) X^T (y_hat - y), dL/db = (2/N) sum(y_hat - y).

Then implement `linreg.py` and run `pytest -q`. The tests compare against `np.linalg.lstsq`
and finite differences. After green: the project (your Datasets/ folder or California housing,
match sklearn to 1e-6) and the break-it list on the assignment page.

Requirements: `numpy`, `pytest` (optional: `scikit-learn`, `matplotlib` for the project).
