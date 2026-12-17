"""M4 W3 applied track: JAX for PyTorch people, up to data-parallel sharding.

Google DeepMind trains in JAX. The ideas are the ones you already know (autograd, vectorization,
compilation, data parallelism) but the style is functional: parameters are pytrees (nested dicts of
arrays), randomness is explicit keys, and parallelism is a sharding annotation. The tests run on CPU
with 8 simulated devices (see conftest.py), so the sharding code is real.
"""
import jax
import jax.numpy as jnp
import numpy as np
from jax.sharding import Mesh, NamedSharding, PartitionSpec as P

try:                                    # moved out of jax.experimental in recent releases
    from jax import shard_map
except ImportError:                     # pragma: no cover
    from jax.experimental.shard_map import shard_map


# ---------- autodiff on pytrees ----------

def mse_loss(params, x, y):
    """Mean squared error of the linear model x @ params["w"] + params["b"].
    params: {"w": (D,), "b": ()}; x: (N, D); y: (N,)."""
    raise NotImplementedError


def loss_and_grads(params, x, y):
    """(loss, grads) of mse_loss with jax.value_and_grad; grads has the same pytree structure as params."""
    raise NotImplementedError


def per_example_grads(params, x, y):
    """Gradient of the loss of each single example, stacked: every leaf gets a leading (N,) axis.
    Use jax.vmap over jax.grad with in_axes=(None, 0, 0); no Python loop."""
    raise NotImplementedError


def sgd_update(params, grads, lr):
    """params - lr * grads for every leaf of an arbitrary pytree (use jax.tree_util.tree_map)."""
    raise NotImplementedError


def make_train_step(lr):
    """Return a jax.jit-compiled step(params, x, y) -> (new_params, loss) doing one SGD step on mse_loss."""
    raise NotImplementedError


# ---------- explicit randomness ----------

def dropout(key, x, rate):
    """Inverted dropout with an explicit PRNG key: zero each element with probability `rate`, scale the
    survivors by 1 / (1 - rate). The same key must give the same mask."""
    raise NotImplementedError


def split_keys(key, n):
    """n independent subkeys from one key (jax.random.split). Never reuse a key for two draws."""
    raise NotImplementedError


# ---------- jnp and control flow ----------

def attention(q, k, v, causal=False):
    """Scaled dot-product attention for (T, D) arrays in jax.numpy, with an optional causal mask."""
    raise NotImplementedError


def scan_cumsum(xs):
    """Cumulative sum of a 1-D array written with jax.lax.scan (carry = running total), the JAX way to
    write a loop that stays inside one compiled program. Returns the same as jnp.cumsum."""
    raise NotImplementedError


def rnn_forward(params, xs, h0):
    """Run h_t = tanh(x_t @ Wx + h_{t-1} @ Wh + b) over xs (T, D) with lax.scan; return all h (T, H).
    params: {"Wx": (D, H), "Wh": (H, H), "b": (H,)}."""
    raise NotImplementedError


# ---------- data parallelism with sharding ----------

def make_mesh(n):
    """A 1-D device mesh over the first n devices with axis name "data"."""
    raise NotImplementedError


def shard_batch(x, mesh):
    """Place x on the mesh split along its first axis over "data" (NamedSharding with P("data"))."""
    raise NotImplementedError


def replicate(tree, mesh):
    """Place every leaf of a pytree on all devices of the mesh (fully replicated, P())."""
    raise NotImplementedError


def dp_grads(params, x, y, mesh):
    """Data-parallel gradients with explicit collectives: shard_map runs the per-device code on its
    slice of the batch (in_specs P(), P("data"), P("data")), computes local grads, then averages them
    with jax.lax.pmean over "data". Equal shard sizes make the result equal the full-batch gradient.
    Pass check_vma=False (check_rep=False on older JAX): otherwise recent JAX already sums the grads of
    replicated params across devices for you, and your pmean would count them 8 times.
    Returns the replicated grads pytree."""
    raise NotImplementedError
