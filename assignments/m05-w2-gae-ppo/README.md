# M5 W1–W2: returns, GAE, PPO loss

Unit-test the pieces of policy-gradient RL before you build the full loop:

- `discounted_returns` (REINFORCE, resets at episode ends)
- `compute_gae` (derive it as an exponentially weighted sum of TD errors first)
- `ppo_clip_loss` and `normalize_advantages`

Tests use small hand-computed numbers. Then build REINFORCE on CartPole and PPO on LunarLander
(Gymnasium) around these functions.

`pytest -q`. Requirements: `numpy`, `pytest` (for the full loop: `torch`, `gymnasium[box2d]`).
