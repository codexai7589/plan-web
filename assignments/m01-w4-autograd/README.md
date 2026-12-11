# M1 W4: autograd twice

1. `value.py`: scalar reverse-mode autodiff (micrograd). Watch Karpathy once, close it, rebuild.
2. `tensor.py`: the same idea vectorized over NumPy arrays. Derive matmul backward from shapes:
   Y = X W  =>  dX = dY W^T,  dW = X^T dY. Broadcasting in `+` means the backward must **sum
   the gradient over broadcast dimensions** ("unbroadcast").

`pytest -q` checks every gradient against finite differences.

Requirements: `numpy`, `pytest`.
