# M4 W3 applied track: JAX, from autograd to data-parallel sharding

Google DeepMind (and Anthropic, for some teams) write models in JAX, and "How to Scale Your Model"
(the JAX scaling book) is how GDM engineers think about parallelism. You already know the ideas from
PyTorch; this kit teaches the functional style:

1. `jax.value_and_grad` on **pytrees** (params are nested dicts), per-example gradients with
   `vmap(grad(...))`, and `tree_map` updates.
2. `jax.jit`: a compiled train step that learns a planted linear model.
3. **Explicit randomness**: dropout with PRNG keys and `split` (same key, same mask).
4. `jax.numpy` attention, and loops as `lax.scan` (a cumulative sum and an RNN).
5. **Sharding** on 8 simulated CPU devices: a `Mesh`, `NamedSharding(P("data"))` for the batch,
   replicated params, a jitted step on sharded inputs that equals the single-device step, and
   `shard_map` + `lax.pmean`: data-parallel gradients with an explicit all-reduce. That's your
   week's DDP-from-scratch, written the JAX way.

Then port your Month 3 GPT's attention block to JAX and check it against your PyTorch version to 1e-5.
Read chapters 1–3 of the scaling book (rooflines, TPUs, sharded matmuls) alongside this week's
distributed-training lectures.

`pip install "jax[cpu]" pytest`, then `pytest -q`. The tests skip if JAX isn't installed.
