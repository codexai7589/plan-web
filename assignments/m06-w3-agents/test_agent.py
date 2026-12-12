import copy
import math
import operator

import pytest

import agent as A

WEATHER = {"type": "object", "additionalProperties": False, "required": ["city"],
           "properties": {"city": {"type": "string"}, "days": {"type": "integer"},
                          "units": {"type": "string", "enum": ["C", "F"]}, "verbose": {"type": "boolean"}}}
ADD = {"type": "object", "required": ["a", "b"], "properties": {"a": {"type": "number"}, "b": {"type": "number"}}}


# ------------------------------------------------------------------ validation + registry
def test_validate_args_accepts_good_input():
    assert A.validate_args(WEATHER, {"city": "Paris", "days": 3, "units": "C", "verbose": True}) == []
    assert A.validate_args(ADD, {"a": 1, "b": 2.5}) == []                 # number takes int and float


@pytest.mark.parametrize("args,field", [({}, "city"), ({"city": "Paris", "days": "3"}, "days"),
                                        ({"city": "Paris", "days": True}, "days"),   # bool is not an int
                                        ({"city": "Paris", "units": "K"}, "units"), ({"city": "Paris", "x": 1}, "x"),
                                        ({"city": 7}, "city")])
def test_validate_args_names_the_bad_field(args, field):
    errs = A.validate_args(WEATHER, args)
    assert len(errs) == 1 and field in errs[0]


def test_validate_args_rejects_non_objects_and_allows_extras_by_default():
    assert A.validate_args(WEATHER, ["Paris"])
    assert A.validate_args(ADD, {"a": 1, "b": 2, "c": 3}) == []


def make_tools():
    t = A.ToolRegistry()
    t.register("add", lambda a, b: a + b, ADD, "Add two numbers")
    t.register("divide", lambda a, b: a / b, ADD, "a / b")
    return t


def test_registry_never_raises():
    t = make_tools()
    assert t.call("add", {"a": 2, "b": 3}) == {"ok": True, "result": 5}
    bad = t.call("add", {"a": 2})
    assert bad["ok"] is False and "b" in bad["error"]
    unknown = t.call("weather", {})
    assert unknown["ok"] is False and "weather" in unknown["error"]
    boom = t.call("divide", {"a": 1, "b": 0})
    assert boom["ok"] is False and boom["error"].startswith("ZeroDivisionError")


def test_registry_specs_and_duplicates():
    t = make_tools()
    assert [s["name"] for s in t.specs()] == ["add", "divide"]
    assert t.specs()[0] == {"name": "add", "description": "Add two numbers", "input_schema": ADD}
    with pytest.raises(ValueError):
        t.register("add", lambda a, b: 0, ADD)


# ------------------------------------------------------------------ the loop
def scripted(actions):
    """A fake LLM that plays back a fixed list of actions and records what it was shown."""
    it = iter(actions)

    def llm(messages):
        llm.seen.append(copy.deepcopy(messages))
        return next(it)
    llm.seen = []
    return llm


def call(name, **args):
    return {"type": "tool", "name": name, "args": args}


def final(text):
    return {"type": "final", "content": text}


def test_happy_path_feeds_tool_results_back():
    llm = scripted([call("add", a=2, b=3), final("5")])
    out = A.run_agent(llm, make_tools(), "What is 2 + 3?")
    assert (out["status"], out["answer"], out["steps"]) == ("done", "5", 2)
    assert [m["role"] for m in out["messages"]] == ["user", "assistant", "tool", "assistant"]
    assert llm.seen[1][-1] == {"role": "tool", "name": "add", "ok": True, "result": 5}


def test_model_can_recover_from_a_bad_call():
    llm = scripted([call("add", a=2), call("add", a=2, b=3), final("5")])
    out = A.run_agent(llm, make_tools(), "2 + 3?")
    assert out["status"] == "done" and out["steps"] == 3
    err = llm.seen[1][-1]
    assert err["ok"] is False and "b" in err["error"]


def test_error_budget_stops_the_loop():
    llm = scripted([call("add", a=1), call("nope"), call("divide", a=1, b=0), final("never")])
    out = A.run_agent(llm, make_tools(), "x", max_errors=3)
    assert (out["status"], out["answer"], out["steps"]) == ("error_budget", None, 3)


def test_repeated_identical_calls_are_stopped_before_running_again():
    runs = []
    t = A.ToolRegistry()
    t.register("search", lambda q: runs.append(q) or "nothing", {"type": "object", "properties": {"q": {"type": "string"}}})
    llm = scripted([call("search", q="x")] * 5)
    out = A.run_agent(llm, t, "find x", max_repeats=3)
    assert out["status"] == "loop" and out["steps"] == 3
    assert runs == ["x", "x"]                                  # the 3rd identical call never ran


def test_different_calls_hit_the_step_cap():
    llm = scripted([call("add", a=i, b=1) for i in range(10)])
    out = A.run_agent(llm, make_tools(), "count", max_steps=4)
    assert (out["status"], out["steps"]) == ("max_steps", 4)
    assert sum(m["role"] == "tool" for m in out["messages"]) == 4


# ------------------------------------------------------------------ graph runtime
def test_linear_graph():
    g = A.StateGraph()
    g.add_node("a", lambda s: {"x": 1})
    g.add_node("b", lambda s: {"y": s["x"] + 1})
    g.set_entry("a")
    g.add_edge("a", "b")
    g.add_edge("b", A.END)
    out = g.run({"q": "hi"})
    assert out["status"] == "done" and out["state"] == {"q": "hi", "x": 1, "y": 2} and out["steps"] == 2


def test_conditional_edges_route_on_state():
    g = A.StateGraph()
    g.add_node("classify", lambda s: {"kind": "math" if any(c.isdigit() for c in s["q"]) else "chat"})
    g.add_node("calc", lambda s: {"answer": "calculator"})
    g.add_node("chat", lambda s: {"answer": "small talk"})
    g.set_entry("classify")
    g.add_conditional_edges("classify", lambda s: "calc" if s["kind"] == "math" else "chat")
    g.add_edge("calc", A.END)
    g.add_edge("chat", A.END)
    assert g.run({"q": "2+2"})["state"]["answer"] == "calculator"
    assert g.run({"q": "hello"})["state"]["answer"] == "small talk"


def fan_out_graph(reducers):
    seen, joins = [], []
    g = A.StateGraph(reducers)
    g.add_node("plan", lambda s: {"notes": []})

    def worker(name):
        def fn(s):
            seen.append(len(s["notes"]))                       # what this branch could see
            return {"notes": [name]}
        return fn
    g.add_node("w1", worker("w1"))
    g.add_node("w2", worker("w2"))
    g.add_node("join", lambda s: joins.append(1) or {"summary": len(s["notes"])})
    g.set_entry("plan")
    g.add_edge("plan", "w1")
    g.add_edge("plan", "w2")
    g.add_edge("w1", "join")
    g.add_edge("w2", "join")
    g.add_edge("join", A.END)
    return g, seen, joins


def test_parallel_branches_need_a_reducer():
    g, seen, joins = fan_out_graph({"notes": operator.add})
    out = g.run({})
    assert out["state"]["notes"] == ["w1", "w2"] and out["state"]["summary"] == 2
    assert seen == [0, 0]                                      # both branches read the same snapshot
    assert joins == [1]                                        # the join ran once
    g, _, _ = fan_out_graph({})
    assert g.run({})["state"]["notes"] == ["w2"]               # no reducer: last writer wins, w1 is lost


def test_mutating_state_in_place_does_nothing():
    def sneaky(s):
        s["x"] = 99                                            # the bug: mutate instead of returning an update
        return {}
    g = A.StateGraph()
    g.add_node("n", sneaky)
    g.set_entry("n")
    g.add_edge("n", A.END)
    state = {"x": 1}
    assert g.run(state)["state"] == {"x": 1} and state == {"x": 1}


def test_cycles_terminate_or_raise():
    g = A.StateGraph()
    g.add_node("inc", lambda s: {"n": s["n"] + 1})
    g.set_entry("inc")
    g.add_conditional_edges("inc", lambda s: A.END if s["n"] >= 3 else "inc")
    assert g.run({"n": 0})["state"]["n"] == 3
    forever = A.StateGraph()
    forever.add_node("spin", lambda s: {})
    forever.set_entry("spin")
    forever.add_edge("spin", "spin")
    with pytest.raises(A.GraphRecursionError):
        forever.run({}, max_supersteps=10)


def approval_graph(ran):
    g = A.StateGraph()
    g.add_node("propose", lambda s: {"plan": "refund $40"})
    g.add_node("execute", lambda s: ran.append(s["plan"]) or {"done": bool(s.get("approved"))})
    g.set_entry("propose")
    g.add_edge("propose", "execute")
    g.add_edge("execute", A.END)
    return g


def test_interrupt_then_resume_with_a_human_decision():
    ran, cp = [], {}
    g = approval_graph(ran)
    out = g.run({}, checkpointer=cp, thread_id="t1", interrupt_before=("execute",))
    assert out["status"] == "interrupted" and out["next"] == ["execute"] and ran == []
    assert cp["t1"]["state"]["plan"] == "refund $40" and cp["t1"]["step"] == 1
    done = g.resume(cp, "t1", update={"approved": True}, interrupt_before=("execute",))
    assert done["status"] == "done" and done["state"]["done"] is True and ran == ["refund $40"]
    assert cp["t1"]["step"] == 2


def test_checkpoints_are_per_thread_and_copies():
    ran, cp = [], {}
    g = approval_graph(ran)
    g.run({}, checkpointer=cp, thread_id="a", interrupt_before=("execute",))
    g.run({}, checkpointer=cp, thread_id="b", interrupt_before=("execute",))
    g.resume(cp, "a", update={"approved": False})
    assert cp["a"]["state"]["done"] is False and "done" not in cp["b"]["state"]


# ------------------------------------------------------------------ metrics
def test_pass_hat_k_measures_reliability():
    assert math.isclose(A.pass_hat_k(10, 7, 1), 0.7)
    assert math.isclose(A.pass_hat_k(10, 7, 3), 35 / 120)
    assert math.isclose(A.pass_at_k(10, 7, 3), 1 - 1 / 120)
    assert A.pass_hat_k(8, 8, 8) == 1.0 and A.pass_hat_k(8, 2, 3) == 0.0
    vals = [A.pass_hat_k(16, 12, k) for k in range(1, 9)]
    assert all(a > b for a, b in zip(vals, vals[1:]))          # falls with k


def test_trace_metrics():
    llm = scripted([call("add", a=1, b=2), call("add", a=1), call("divide", a=4, b=2), final("2")])
    out = A.run_agent(llm, make_tools(), "x")
    m = A.trace_metrics(out["messages"], ["add", "lookup"])
    assert m == {"tool_calls": 3, "tool_errors": 1, "precision": 0.5, "recall": 0.5}
    assert A.trace_metrics([{"role": "user", "content": "hi"}], []) == {"tool_calls": 0, "tool_errors": 0, "precision": 1.0, "recall": 1.0}
