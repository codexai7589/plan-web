"""Vectorized autograd on NumPy arrays. Every op records a closure that accumulates grads."""
import numpy as np


def unbroadcast(grad, shape):
    """Sum `grad` down to `shape` (reverse of NumPy broadcasting). Needed by + and *."""
    raise NotImplementedError


class Tensor:
    def __init__(self, data, _children=(), requires_grad=True):
        self.data = np.asarray(data, dtype=np.float64)
        self.grad = np.zeros_like(self.data)
        self.requires_grad = requires_grad
        self._backward = lambda: None
        self._prev = set(_children)

    @property
    def shape(self):
        return self.data.shape

    def __add__(self, other):
        """Elementwise with broadcasting."""
        raise NotImplementedError

    def __mul__(self, other):
        """Elementwise with broadcasting."""
        raise NotImplementedError

    def __matmul__(self, other):
        """2-D matmul (N, K) @ (K, M)."""
        raise NotImplementedError

    def relu(self):
        raise NotImplementedError

    def sum(self):
        """Sum of all elements -> scalar Tensor."""
        raise NotImplementedError

    def mean(self):
        """Mean of all elements -> scalar Tensor."""
        raise NotImplementedError

    def softmax_cross_entropy(self, targets):
        """self: logits (B, V); targets: int array (B,). Mean CE -> scalar Tensor.
        Fused for stability: backward is (softmax - onehot) / B."""
        raise NotImplementedError

    def backward(self):
        """Topological order; seed grad with ones; call each _backward in reverse."""
        raise NotImplementedError
