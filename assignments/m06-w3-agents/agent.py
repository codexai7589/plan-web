"""M6 W3 applied track: an agent harness from scratch (standard library only).

The three layers inside every agent framework:
1. tools: a registry with JSON-schema-lite validation, so bad arguments go back to the model as an
   error message instead of crashing the loop;
2. the loop: model -> tool call -> result -> model ..., with explicit termination (final answer,
   step cap, error budget, repeated-call detection);
3. a graph runtime (the idea behind LangGraph): nodes return partial state updates, reducers merge
   parallel branches, checkpoints let a run pause for a human and resume.
Plus the reliability metrics agent benchmarks report (pass^k) and step-level trace metrics.

The "LLM" in the tests is scripted: a function messages -> action dict, so your code never parses
free text and every test is deterministic.
"""
import copy
import json
import math

END = "__end__"
TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "array": list, "object": dict}


# ------------------------------------------------------------------ tools
def validate_args(schema, args):
    """JSON-schema-lite. schema = {"type": "object", "properties": {field: {"type": T, "enum": [...]}},
    "required": [...], "additionalProperties": bool (default True)}; T is a key of TYPES; "enum" is optional.
    -> list of error strings ([] when valid). Every error message contains the field's name.
    Rules: args must be a dict (else one error); every required field is present; a present field
    with a "type" has that type (bool is NOT an integer or a number); a value with an "enum" is in it;
    with additionalProperties False, a field not in properties is an error."""
    raise NotImplementedError


class ToolRegistry:
    """Name -> (function, schema, description)."""

    def __init__(self):
        raise NotImplementedError

    def register(self, name, fn, schema, description=""):
        """Add a tool; fn is called as fn(**args). Registering the same name twice raises ValueError."""
        raise NotImplementedError

    def specs(self):
        """-> [{"name": ..., "description": ..., "input_schema": schema}] sorted by name
        (what you send to the model so it knows which tools exist)."""
        raise NotImplementedError

    def call(self, name, args):
        """Run a tool. Never raises. -> {"ok": True, "result": value}, or {"ok": False, "error": message} for:
        an unknown tool (message contains the name), invalid arguments (the validate_args errors joined
        with "; "), or an exception inside the tool (message "<ExceptionType>: <text>")."""
        raise NotImplementedError


# ------------------------------------------------------------------ the loop
def run_agent(llm, tools, task, max_steps=8, max_errors=3, max_repeats=3):
    """The agent loop. messages starts as [{"role": "user", "content": task}].
    Each step: action = llm(messages); append {"role": "assistant", **action}; then
      {"type": "final", "content": text}        -> stop with status "done" and answer = text;
      {"type": "tool", "name": n, "args": a}    -> if this is the max_repeats-th identical call in a row
                                                   (same name and same args), do NOT run it: stop with
                                                   status "loop"; else r = tools.call(n, a) and append
                                                   {"role": "tool", "name": n, **r}.
    After max_errors failed tool calls in total: stop with "error_budget". After max_steps model calls
    without a final answer: stop with "max_steps".
    -> {"status": ..., "answer": text or None, "steps": number of llm calls, "messages": messages}."""
    raise NotImplementedError


# ------------------------------------------------------------------ graph runtime
class GraphRecursionError(RuntimeError):
    pass


class StateGraph:
    """A tiny LangGraph. The state is a dict. A node is fn(state) -> dict of updates (a partial state);
    a node that mutates its input instead of returning an update changes nothing.
    reducers: {key: fn(old, new) -> merged} (e.g. operator.add to append lists); a key without a
    reducer is overwritten by the update."""

    def __init__(self, reducers=None):
        raise NotImplementedError

    def add_node(self, name, fn):
        raise NotImplementedError

    def add_edge(self, src, dst):
        """dst is a node name or END. Several edges from one node = fan-out (they run in parallel)."""
        raise NotImplementedError

    def add_conditional_edges(self, src, router):
        """router(state) -> a node name, END, or a list of them (dynamic fan-out)."""
        raise NotImplementedError

    def set_entry(self, name):
        raise NotImplementedError

    def apply(self, state, update):
        """-> a NEW dict: state with every key of update merged by its reducer, or overwritten if the key
        has no reducer. If the key is not in state yet, store the new value as is (no reducer call)."""
        raise NotImplementedError

    def successors(self, node, state):
        """The static edges of node, in the order they were added, then the router's result if node has a
        router (a single name becomes a one-item list)."""
        raise NotImplementedError

    def _loop(self, state, active, step, resuming, checkpointer, thread_id, interrupt_before, max_supersteps):
        """Bulk-synchronous supersteps (Pregel). Repeat:
          1. drop END from active; nothing left -> return {"status": "done", "state": state, "steps": step}.
          2. if some active node is in interrupt_before, unless this is the first superstep of a resume:
             save the checkpoint and return {"status": "interrupted", "state": state, "next": active}.
          3. if step == max_supersteps: raise GraphRecursionError.
          4. run EVERY active node on its own deep copy of the same snapshot (parallel branches do not
             see each other's writes); then apply the updates in the order of active; step += 1.
          5. next active = successors of each active node, in order, without duplicates (a join node
             reached from two branches runs once).
          6. checkpoint.
        Checkpoint = checkpointer[thread_id] = {"state": deep copy of state, "next": active, "step": step}
        (only when a checkpointer dict is given)."""
        raise NotImplementedError

    def run(self, state, checkpointer=None, thread_id="default", interrupt_before=(), max_supersteps=25):
        """Start at the entry node with a copy of state (see _loop)."""
        raise NotImplementedError

    def resume(self, checkpointer, thread_id="default", update=None, interrupt_before=(), max_supersteps=25):
        """Continue from checkpointer[thread_id]: apply `update` (e.g. a human's decision) to the saved
        state with the reducers, then continue from the saved "next" nodes and saved step count, without
        stopping at the interrupt that paused the run."""
        raise NotImplementedError


# ------------------------------------------------------------------ agent metrics
def pass_at_k(n, c, k):
    """At least one of k trials succeeds, unbiased from n trials with c successes: 1 - C(n-c, k) / C(n, k)."""
    raise NotImplementedError


def pass_hat_k(n, c, k):
    """tau-bench's pass^k: ALL k independent trials succeed (reliability, not luck), unbiased from n
    trials with c successes: C(c, k) / C(n, k). It falls fast with k unless the agent is consistent."""
    raise NotImplementedError


def trace_metrics(messages, expected_tools):
    """Step-level metrics from a run's messages:
    {"tool_calls": number of tool messages, "tool_errors": tool messages with ok False,
     "precision": |distinct tools called & expected| / |distinct tools called|,
     "recall": |distinct tools called & expected| / |expected|}. An empty denominator gives 1.0."""
    raise NotImplementedError
