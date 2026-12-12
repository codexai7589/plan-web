"""M6 W1 applied track: decoding strategies (NumPy).

A "model" is any function next_logits(prefix) -> (V,) array of next-token logits, where prefix is the
list of tokens so far. Next week GRPO samples G completions per prompt; this week you own every knob
that shapes them: greedy, beam search with a length penalty, temperature, min-p, repetition and
frequency/presence penalties, and grammar-constrained decoding (structured outputs).
"""
import numpy as np


def log_softmax(logits):
    """Numerically stable log-softmax of a 1-D array (subtract the max first). -inf stays -inf."""
    raise NotImplementedError


def sequence_logprob(next_logits, prompt, tokens):
    """Sum of log p(token_i | prompt + tokens[:i]) over the new tokens."""
    raise NotImplementedError


def greedy(next_logits, prompt, max_new, eos=None):
    """Append the argmax token (ties: smallest id) until max_new new tokens, or until eos has been
    appended (eos is kept). -> the full sequence (prompt + new tokens) as a list."""
    raise NotImplementedError


def beam_search(next_logits, prompt, beam, max_new, eos=None, alpha=0.0):
    """Beam search on the sum of log-probs of the new tokens.
    Start with one live hypothesis (the prompt, score 0). Each step: expand every live hypothesis by
    every token, enumerating candidates in (hypothesis order, token id) order; keep the `beam` best
    candidates by score (stable sort, so ties keep enumeration order). A kept candidate whose last
    token is eos is finished: move it to the finished list, so fewer hypotheses stay live. Stop after
    max_new steps or when nothing is live; the live hypotheses left at the end count as finished.
    Pick the finished hypothesis with the largest score / n_new ** alpha, where n_new is its number of
    new tokens (alpha = 0: raw score; alpha > 0 favors longer outputs; ties: the earliest finished).
    -> (full sequence as a list, raw score)."""
    raise NotImplementedError


# ------------------------------------------------------------------ logit processors
def apply_temperature(logits, t):
    """logits / t. t == 0 means greedy: an array that is 0.0 at the argmax (smallest id on ties) and
    -inf everywhere else."""
    raise NotImplementedError


def min_p_filter(logits, p_base):
    """min-p (Nguyen et al. 2024): keep the tokens whose probability is >= p_base * (largest
    probability); set the others to -inf. The cut adapts: tight when the model is sure, loose when not."""
    raise NotImplementedError


def repetition_penalty(logits, prev_tokens, penalty):
    """CTRL-style penalty. For every DISTINCT token in prev_tokens: divide its logit by penalty if the
    logit is positive, multiply it by penalty otherwise. Returns a new array."""
    raise NotImplementedError


def frequency_presence_penalty(logits, prev_tokens, freq, presence):
    """OpenAI-style: logit[t] -= freq * count(t in prev_tokens) + presence * (count > 0)."""
    raise NotImplementedError


def sample(logits, rng):
    """Draw one token id from softmax(logits) using rng.choice (rng: np.random.Generator).
    -inf logits get probability exactly 0."""
    raise NotImplementedError


# ------------------------------------------------------------------ structured outputs
class DFA:
    """A token-level automaton. trans: {state: {token: next_state}}; start: the start state;
    accept: the states where the output may end."""

    def __init__(self, trans, start, accept):
        raise NotImplementedError

    def allowed(self, state, eos):
        """Sorted list of the tokens allowed in `state`: those with a transition, plus eos if the state
        is accepting."""
        raise NotImplementedError

    def accepts(self, tokens):
        """True if the token sequence drives the DFA from start to an accepting state."""
        raise NotImplementedError


def constrained_greedy(next_logits, dfa, prompt, max_new, eos):
    """Greedy decoding that can only produce token strings the DFA accepts (what Outlines and
    XGrammar do once a regex or JSON schema is compiled to an automaton). Each step: set every token
    not in dfa.allowed(state, eos) to -inf, take the argmax; stop at eos (not included in the output)
    or after max_new tokens. -> (generated tokens without eos, final state)."""
    raise NotImplementedError
