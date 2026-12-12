"""M9 W1 applied track: RL environments and verifiers for agents (standard library only).

RL with verifiable rewards (RLVR) trains agents inside environments: a sandboxed copy of an app, a
task, and a verifier that scores the OUTCOME. The policy optimizes whatever the verifier rewards, so a
verifier that can be gamed will be gamed. Two environments:

1. InventoryEnv: a small stateful app driven by tool calls. The verifier reads the final STATE (not
   what the agent says it did) and rejects side effects.
2. run_tests + CodeEnv: a coding task. Hidden tests run in a fresh subprocess per test with a timeout,
   and the comparison happens in the parent process on plain JSON. That defeats the classic hacks:
   printing a fake score, exiting early, returning an object whose __eq__ always says True, and
   special-casing the visible tests.

A subprocess is NOT a security boundary. Production environments add a container or microVM with no
network, CPU and memory limits, and a read-only filesystem.
"""
import json
import random
import subprocess
import sys

ITEMS = ["A", "B", "C", "D", "E"]


def verify(initial, final, task, answer):
    """Outcome verifier for InventoryEnv: 1.0 if final[target] == initial[target] + delta, every other
    item is unchanged, and answer == final[target]; otherwise 0.0."""
    raise NotImplementedError


class InventoryEnv:
    """A gym-style environment: reset(seed) -> obs; step(action) -> (obs, reward, done, info).
    World: rng = random.Random(seed); qty[i] = rng.randint(0, 20) for i in ITEMS (in order); then
    target = rng.choice(ITEMS), delta = rng.randint(1, 9).
    Goal: raise target's qty by delta, then submit the new qty.
    reset returns {"task": {"target": target, "delta": delta}, "items": ITEMS} (no quantities: the agent
    must call get). Actions:
      {"tool": "get", "id": i}              -> obs {"qty": current qty}
      {"tool": "set", "id": i, "qty": q}    -> obs {"ok": True}; q must be an int >= 0 (not a bool)
      {"tool": "submit", "answer": n}       -> done; reward = verify(initial, current, task, n)
    Anything else -> obs {"error": message}, reward 0.0, not done. Every action counts as a step; when
    step number max_steps is not a submit, the episode ends (done) with reward 0.0.
    info = {"steps": steps taken}. Calling step after the episode ended raises RuntimeError."""

    def __init__(self, max_steps=10):
        raise NotImplementedError

    def reset(self, seed=0):
        raise NotImplementedError

    def step(self, action):
        raise NotImplementedError


# ------------------------------------------------------------------ code verifier
HARNESS = "\nimport json as _j, sys as _s\n_a = _j.loads(_s.stdin.read())\nprint(_j.dumps({entry}(*_a)))\n"


def run_one(code, entry, args, timeout=5.0):
    """Run code + HARNESS (with {entry} filled in) in a fresh process: [sys.executable, "-I", "-c", script],
    stdin = json.dumps(args), capturing stdout as text. -> the parsed JSON of the LAST non-empty stdout
    line, or None on a timeout, a non-zero exit code, no output, or unparsable output."""
    raise NotImplementedError


def same(a, b):
    """Strict equality of plain JSON values: json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True),
    so 1, 1.0 and true all differ."""
    raise NotImplementedError


def run_tests(code, entry, tests, timeout=5.0):
    """tests: list of (args, expected). Each test: got = run_one(code, entry, args, timeout); it passes
    only if got is not None and same(got, expected). The child never sees `expected`.
    -> {"passed": int, "total": int, "fails": [indices of failed tests]}."""
    raise NotImplementedError


TASKS = [
    {"prompt": "Write add(a, b) that returns a + b.", "entry": "add",
     "visible": [([1, 2], 3)], "hidden": [([2, 3], 5), ([-1, 1], 0), ([10, 5], 15)]},
    {"prompt": "Write rev(s) that returns the string reversed.", "entry": "rev",
     "visible": [(["ab"], "ba")], "hidden": [(["hello"], "olleh"), ([""], ""), (["a b"], "b a")]},
    {"prompt": "Write fib(n) with fib(0) = 0 and fib(1) = 1.", "entry": "fib",
     "visible": [([5], 5)], "hidden": [([0], 0), ([1], 1), ([10], 55), ([30], 832040)]},
]


class CodeEnv:
    """reset(seed) picks TASKS[seed % len(TASKS)] -> {"prompt", "entry", "visible": the visible tests}.
    step({"type": "run", "code": c}) -> obs = run_tests on the VISIBLE tests (feedback for the agent),
        reward 0.0, not done; at most max_runs of these: the next one ends the episode with reward 0.0.
    step({"type": "submit", "code": c}) -> done; r = run_tests on the HIDDEN tests;
        reward = 1.0 if every hidden test passes else 0.0 (binary, as in RLVR); obs = r.
    Any other action -> obs {"error": ...}, reward 0.0, not done. info = {}.
    step after the end raises RuntimeError."""

    def __init__(self, max_runs=3, timeout=5.0):
        raise NotImplementedError

    def reset(self, seed=0):
        raise NotImplementedError

    def step(self, action):
        raise NotImplementedError
