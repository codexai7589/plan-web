# Phase 2 kit: deep RL (weeks 61–65)

The tested core of each algorithm, in numpy, on small environments you can check exactly. `envs.py` is complete: a gridworld (optionally slippery) with an expert, a tabular chain MDP, and a 1-D point mass. Once a module passes, do the week's full build (CartPole, Pendulum) in PyTorch with `gymnasium`.

| Module | Week | What you implement |
|---|---|---|
| `bc.py` | 61 | a tabular policy fit by majority vote, rollouts, behavior cloning and DAgger. On the slippery grid, cloning drifts into states the expert never visited; DAgger labels the learner's own states and nearly matches the expert |
| `dqn.py` | 62 | a circular replay buffer, DQN and Double DQN targets, ε schedules, the Huber loss, value iteration, tabular Q-learning, and the max operator's over-estimation (and how a second estimate removes it) |
| `mbrl.py` | 63 | least-squares dynamics fitting, predicted sequence cost, random shooting, CEM (beats random shooting on the same budget), MPC with a learned model, and a bootstrap ensemble whose disagreement grows away from the data |
| `offline.py` | 64 | UCB1, ε-greedy and Thompson regret curves; offline Q-learning from a logged dataset where naive backups trust actions the data never tried, and CQL's push-down that keeps the greedy action inside the data; IQL's expectile loss and AWR weights |
| `sac.py` | 65 | the soft value (log-sum-exp), the softmax policy, the discrete-SAC target, soft value iteration with a temperature sweep, the tanh-Gaussian log-probability in its stable form, the temperature loss and Polyak averaging |

`pytest test_dqn.py -q` for one module, `pytest -q` for all. Requirements: `numpy`, `pytest`.
