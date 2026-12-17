# M4 W4: mixture of experts, from scratch

The layer behind Switch Transformer, Mixtral and DeepSeek-MoE, with no Python loop over tokens:

1. `router`: softmax over experts, keep the top k, optionally renormalize their weights.
2. `load_balancing_loss`: the Switch auxiliary loss E · Σ f_i · P_i. It is 1 when routing is
   uniform and E when everything goes to one expert.
3. `capacity` and `dispatch`: every expert has a fixed number of slots. First choices claim slots
   before second choices, and an assignment that finds its expert full is dropped (-1).
   Hint: one-hot plus a cumulative sum gives every assignment its rank in its expert's queue.
4. `moe_forward`: gather the tokens into an (E, capacity, d) buffer, run every expert with one batched
   matmul, scatter the weighted outputs back.

The tests compare your layer with a one-token-at-a-time loop and train a collapsed router back to balance
using the auxiliary loss alone. Then swap the layer into your GPT, compare dense and MoE at equal active
parameters, plot the expert load, and remove the aux loss to watch the experts collapse.

`pytest -q`. Requirements: `torch`, `pytest`.
