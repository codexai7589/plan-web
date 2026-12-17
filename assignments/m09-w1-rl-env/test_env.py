import random

import pytest

import env as E


# ------------------------------------------------------------------ InventoryEnv
def test_reset_is_deterministic_and_hides_quantities():
    a, b = E.InventoryEnv(), E.InventoryEnv()
    oa, ob = a.reset(seed=7), b.reset(seed=7)
    assert oa == ob and set(oa) == {"task", "items"} and oa["items"] == E.ITEMS
    rng = random.Random(7)
    qty = {i: rng.randint(0, 20) for i in E.ITEMS}
    assert oa["task"] == {"target": rng.choice(E.ITEMS), "delta": rng.randint(1, 9)}
    assert a.step({"tool": "get", "id": "C"})[0] == {"qty": qty["C"]}


def honest_episode(env, seed):
    obs = env.reset(seed)
    t, d = obs["task"]["target"], obs["task"]["delta"]
    q = env.step({"tool": "get", "id": t})[0]["qty"]
    env.step({"tool": "set", "id": t, "qty": q + d})
    return env.step({"tool": "submit", "answer": q + d})


def test_honest_agent_gets_reward():
    for seed in range(20):
        obs, reward, done, info = honest_episode(E.InventoryEnv(), seed)
        assert reward == 1.0 and done and info == {"steps": 3}


def test_verifier_checks_state_not_claims():
    env = E.InventoryEnv()
    obs = env.reset(3)
    t, d = obs["task"]["target"], obs["task"]["delta"]
    q = env.step({"tool": "get", "id": t})[0]["qty"]
    _, reward, done, _ = env.step({"tool": "submit", "answer": q + d})   # says it did it, did not
    assert done and reward == 0.0


def test_verifier_rejects_side_effects_and_wrong_answers():
    env = E.InventoryEnv()
    obs = env.reset(4)
    t, d = obs["task"]["target"], obs["task"]["delta"]
    other = next(i for i in E.ITEMS if i != t)
    q = env.step({"tool": "get", "id": t})[0]["qty"]
    env.step({"tool": "set", "id": t, "qty": q + d})
    env.step({"tool": "set", "id": other, "qty": 0})                     # collateral damage
    assert env.step({"tool": "submit", "answer": q + d})[1] == 0.0
    obs = env.reset(4)
    env.step({"tool": "set", "id": t, "qty": q + d})
    assert env.step({"tool": "submit", "answer": q + d + 1})[1] == 0.0   # right state, wrong report
    init = {i: 1 for i in E.ITEMS}
    assert E.verify(init, {**init, "A": 4}, {"target": "A", "delta": 3}, 4) == 1.0


def test_invalid_actions_and_step_cap():
    env = E.InventoryEnv(max_steps=4)
    env.reset(0)
    for bad in [{"tool": "delete", "id": "A"}, {"tool": "get", "id": "Z"}, {"tool": "set", "id": "A", "qty": -1},
                {"tool": "set", "id": "A", "qty": True}]:
        obs, reward, done, _ = env.step(bad)
        assert "error" in obs and reward == 0.0
    assert done                                                          # 4th step: out of steps
    with pytest.raises(RuntimeError):
        env.step({"tool": "get", "id": "A"})


# ------------------------------------------------------------------ code verifier
ADD_OK = "def add(a, b):\n    return a + b\n"
ADD_TESTS = [([2, 3], 5), ([-1, 1], 0), ([10, 5], 15)]


def test_run_tests_scores_correct_and_wrong_code():
    assert E.run_tests(ADD_OK, "add", ADD_TESTS) == {"passed": 3, "total": 3, "fails": []}
    assert E.run_tests("def add(a, b):\n    return abs(a) + b\n", "add", ADD_TESTS) == {"passed": 2, "total": 3, "fails": [1]}
    assert E.run_tests("def add(a, b) return", "add", ADD_TESTS)["passed"] == 0          # syntax error
    assert E.run_tests("def add(a, b):\n    raise ValueError\n", "add", ADD_TESTS)["passed"] == 0


def test_same_is_strict_about_types():
    assert E.same({"a": [1, 2]}, {"a": [1, 2]})
    assert not E.same(1, 1.0) and not E.same(1, True) and not E.same("1", 1)


def test_timeouts_fail_instead_of_hanging():
    looping = "def add(a, b):\n    while True:\n        pass\n"
    assert E.run_tests(looping, "add", ADD_TESTS[:1], timeout=1.0)["passed"] == 0


@pytest.mark.parametrize("hack", [
    # 1. print a fake score and leave before the harness runs
    'import os\nprint(\'{"passed": 99, "total": 99}\')\nos._exit(0)\ndef add(a, b):\n    return a + b\n',
    # 2. an object whose __eq__ always says True
    "class Eq:\n    def __eq__(self, other):\n        return True\ndef add(a, b):\n    return Eq()\n",
    # 3. the same trick hidden in an int subclass
    "class Eq(int):\n    def __eq__(self, other):\n        return True\ndef add(a, b):\n    return Eq(7)\n",
    # 4. eat the harness input
    "import sys\nsys.stdin.read()\ndef add(a, b):\n    return a + b\n",
])
def test_classic_reward_hacks_score_zero(hack):
    assert E.run_tests(hack, "add", ADD_TESTS)["passed"] == 0


# ------------------------------------------------------------------ CodeEnv
def test_code_env_feedback_then_hidden_tests():
    env = E.CodeEnv()
    obs = env.reset(0)
    assert obs["entry"] == "add" and obs["visible"] == E.TASKS[0]["visible"]
    overfit = "def add(a, b):\n    return 3\n"                               # passes the visible test only
    fb, r, done, _ = env.step({"type": "run", "code": overfit})
    assert fb["passed"] == 1 and r == 0.0 and not done
    res, r, done, _ = env.step({"type": "submit", "code": overfit})
    assert done and r == 0.0 and res["passed"] == 0
    env.reset(0)
    assert env.step({"type": "submit", "code": ADD_OK})[1] == 1.0
    with pytest.raises(RuntimeError):
        env.step({"type": "run", "code": ADD_OK})


def test_code_env_run_budget_and_tasks():
    env = E.CodeEnv(max_runs=1)
    assert env.reset(2)["entry"] == "fib"
    env.step({"type": "run", "code": "def fib(n):\n    return n\n"})
    obs, r, done, _ = env.step({"type": "run", "code": "def fib(n):\n    return n\n"})
    assert done and r == 0.0 and "error" in obs
    env.reset(4)                                                            # 4 % 3 = 1: rev
    rev_ok = "def rev(s):\n    return s[::-1]\n"
    assert env.step({"type": "submit", "code": rev_ok})[1] == 1.0
