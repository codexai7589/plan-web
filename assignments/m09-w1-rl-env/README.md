# M9 W1 applied track: RL environments and verifiers

Building environments and verifiers is one of the fastest-growing kinds of RL work at frontier labs. Reasoning
and agentic models train with verifiable rewards, and a policy learns whatever the verifier pays for.
That includes the verifier's bugs. Build two environments with the standard library:

1. `InventoryEnv`: a gym-style sandboxed app driven by tool calls (`get` / `set` / `submit`). Its
   `verify` reads the final **state**, never the agent's claims, and fails any side effect. The tests
   run three agents that should get zero: one that says it did the task without doing it, one with
   collateral damage, and one that reports the wrong number.
2. `run_tests` + `CodeEnv`: a coding task with visible tests (for feedback) and hidden tests (for
   the reward). Each test runs in a fresh `python -I` subprocess with a timeout, and the comparison
   happens in the parent on plain JSON. The tests replay four classic reward hacks and expect each to
   score 0: a printed fake score with an early exit, an object whose `__eq__` always returns True, the
   same trick inside an `int` subclass, and swallowing the harness input. A fifth hack, overfitting the
   visible tests, gets zero reward on submit.

Then connect it to M6: run your GRPO loop (or a small instruct model with best-of-n) against
`CodeEnv` with 30 tasks of your own. Plot reward per step. Read 20 high-reward samples by hand and look
for any that "pass" without solving the task. Write a half-page "verifier threat model" for one real
environment you would build, such as a spreadsheet, a ticketing system or a browser: what the agent
could tamper with, and how you would sandbox it (container or microVM, no network, resource limits).

Read alongside: DeepSeek-AI 2025 (R1, RL with rule-based rewards), the SWE-bench and SWE-RL papers, the
open-source `verifiers` library (environments for LLM RL), and Krakovna et al.'s list of
specification-gaming examples.

`pytest -q`. Requirements: `pytest` (standard library only; the code tests start subprocesses).
