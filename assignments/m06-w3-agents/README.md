# M6 W3 applied track: an agent harness from scratch

Agent frameworks wrap three small ideas. Build them yourself with the standard library, so no
framework is a black box in an interview:

1. **Tools.** `validate_args` (a JSON-schema subset) and `ToolRegistry.call`, which never raises. Bad
   arguments, unknown tools and exceptions go back to the model as messages it can recover from.
2. **The loop.** `run_agent` runs model → tool → result → model. It stops for exactly four reasons: a final
   answer, the step cap, the error budget, and repeated identical calls. The repeated call is
   refused, never re-run. The tests use a scripted fake LLM, so every run is deterministic.
3. **A graph runtime** (the idea behind LangGraph): `StateGraph` with nodes that return partial updates,
   conditional edges, fan-out, **reducers**, checkpoints per thread, and interrupt → human decision → resume.
   The tests show the two classic bugs. Without a reducer, parallel branches overwrite each other. A node that
   mutates the state in place changes nothing.
4. **Agent metrics.** `pass_hat_k` (τ-bench) measures whether *all* k trials succeed: reliability, which
   pass@k hides. `trace_metrics` gives the step-level view (tool-call precision/recall, error count).

Then wire it to a real model. Use the Claude or OpenAI tool-calling API with 3 real tools (search, calculator,
a read-only SQL query). Run 20 tasks × 5 trials, and report pass^1, pass^3 and the failure modes you saw (wrong
tool, bad arguments, early stop, loops). Write one paragraph on a task where an agent is the *wrong*
design and a fixed workflow is better.

Read alongside: Yao et al. 2022 (ReAct), Yao et al. 2024 (τ-bench), Anthropic's "Building effective
agents" (2024), the Model Context Protocol docs, and the LangGraph concepts page (state, reducers, checkpointers).

`pytest -q`. Requirements: `pytest` (standard library only).
