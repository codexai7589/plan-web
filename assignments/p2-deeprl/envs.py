"""Small environments for the deep-RL kit. This file is complete: read it, don't edit it.

GridWorld   n×n grid, start top-left, goal bottom-right, cost 1 per step, optional slip (a random action).
chain_mdp   a tabular MDP (P, R) where going right pays and going left is a trap for naive offline RL.
PointMass   1-D position/velocity, s' = A s + B a + noise, cost pos² + 0.1 a²: for model-based RL.
"""
import numpy as np

UP, RIGHT, DOWN, LEFT = 0, 1, 2, 3
MOVES = {UP: (-1, 0), RIGHT: (0, 1), DOWN: (1, 0), LEFT: (0, -1)}


class GridWorld:
    """States are r * n + c. Actions 0..3 = up, right, down, left; moving into a wall stays put.
    With probability slip the chosen action is replaced by a uniformly random one."""

    def __init__(self, n=6, slip=0.0):
        self.n, self.slip = n, slip
        self.n_states, self.n_actions = n * n, 4
        self.goal = n * n - 1

    def reset(self, rng):
        return 0

    def step(self, s, a, rng):
        if self.slip and rng.random() < self.slip:
            a = int(rng.integers(4))
        r, c = divmod(s, self.n)
        dr, dc = MOVES[a]
        r, c = min(max(r + dr, 0), self.n - 1), min(max(c + dc, 0), self.n - 1)
        s2 = r * self.n + c
        return s2, 1.0, s2 == self.goal

    def expert(self):
        """The expert's policy table: go right along the row until the last column, then down."""
        pol = np.zeros(self.n_states, dtype=int)
        for s in range(self.n_states):
            r, c = divmod(s, self.n)
            pol[s] = RIGHT if c < self.n - 1 else DOWN
        return pol


def chain_mdp(n=6, slip=0.1):
    """A chain 0..n-1. Action 1 moves right, action 0 moves left (each slips the other way with prob slip).
    Reward 1 for being in the last state (any action), 0 elsewhere. Returns P (n, 2, n) and R (n, 2)."""
    P = np.zeros((n, 2, n))
    for s in range(n):
        left, right = max(s - 1, 0), min(s + 1, n - 1)
        P[s, 1, right] += 1 - slip
        P[s, 1, left] += slip
        P[s, 0, left] += 1 - slip
        P[s, 0, right] += slip
    R = np.zeros((n, 2))
    R[n - 1] = 1.0
    return P, R


class PointMass:
    """s = [position, velocity]; s' = A s + B a + noise_sd * N(0, I); cost = pos² + 0.1 a²; never done."""

    def __init__(self, dt=0.1, noise_sd=0.0, start=2.0):
        self.A = np.array([[1.0, dt], [0.0, 1.0]])
        self.B = np.array([[0.0], [dt]])
        self.noise_sd, self.start = noise_sd, start

    def reset(self, rng):
        return np.array([self.start, 0.0])

    def dynamics(self, s, a):
        """Noise-free next state for batches: s (..., 2), a (..., 1)."""
        return s @ self.A.T + a @ self.B.T

    def cost(self, s, a):
        return s[..., 0] ** 2 + 0.1 * a[..., 0] ** 2

    def step(self, s, a, rng):
        a = np.atleast_1d(np.asarray(a, dtype=np.float64))
        s2 = self.dynamics(s, a)
        if self.noise_sd:
            s2 = s2 + self.noise_sd * rng.normal(size=2)
        return s2, float(self.cost(s, a)), False
