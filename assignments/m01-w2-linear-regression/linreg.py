"""M1 W2: linear regression from scratch (NumPy). Shapes: X (N, D), y (N, 1), w (D, 1), b float."""
import numpy as np


def predict(X, w, b):
    """-> y_hat (N, 1)."""
    raise NotImplementedError


def mse(y, y_hat):
    """-> scalar."""
    raise NotImplementedError


def grad(X, y, w, b):
    """Gradient of mse(y, predict(X, w, b)) -> (dw (D, 1), db float)."""
    raise NotImplementedError


def numerical_grad(f, w, h=1e-5):
    """Central finite differences of scalar function f at array w (any shape) -> array like w.
    You will use this to check grad(). Use float64."""
    raise NotImplementedError


def fit_gd(X, y, lr=0.1, steps=1000):
    """Full-batch gradient descent from w=0, b=0. -> (w, b, losses list)."""
    raise NotImplementedError


def fit_sgd(X, y, lr=0.01, epochs=50, seed=0):
    """Stochastic GD, batch size 1, reshuffle every epoch. -> (w, b, losses-per-epoch list)."""
    raise NotImplementedError


def fit_minibatch(X, y, lr=0.05, epochs=100, batch_size=32, seed=0):
    """Mini-batch GD. -> (w, b, losses-per-epoch list)."""
    raise NotImplementedError


def fit_normal_equation(X, y):
    """Closed form via the normal equation with a bias column. Use np.linalg.solve (not inv).
    -> (w (D, 1), b float)."""
    raise NotImplementedError


def fit_lstsq(X, y):
    """Least squares via np.linalg.lstsq with a bias column (works for collinear X).
    -> (w (D, 1), b float)."""
    raise NotImplementedError


def standardize(X, mean=None, std=None):
    """Column-wise standardization. If mean/std are None compute them from X.
    -> (X_std, mean (D,), std (D,)). Guard against std == 0."""
    raise NotImplementedError


def r2_score(y, y_hat):
    """Coefficient of determination: 1 - SS_res / SS_tot. -> float."""
    raise NotImplementedError
