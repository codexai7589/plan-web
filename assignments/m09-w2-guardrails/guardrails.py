"""M9 W2 applied track: guardrails for LLM apps (standard library only).

Defense in depth around a model you cannot fully trust: redact sensitive data before it reaches the
model or your logs, flag likely prompt injection, sanitize untrusted tool output, validate structured
output, and let a policy engine (not the model) decide which tool calls may run. No single layer is
enough. What matters is that each one is code with tests, not a prompt you hope the model follows.

The regexes are given (writing robust PII regexes is a rabbit hole); you write the logic around them.
"""
import json
import posixpath
import re
import unicodedata

PII_PATTERNS = [  # (type, regex), applied in this order
    ("EMAIL", r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"),
    ("SSN", r"\b\d{3}-\d{2}-\d{4}\b"),
    ("CARD", r"\b(?:\d[ -]?){12,18}\d\b"),
    ("PHONE", r"(?:\+1[ -])?(?:\(\d{3}\) ?|\b\d{3}[-.])\d{3}[-.]\d{4}\b"),
    ("DATE", r"\b(?:\d{2}/\d{2}/\d{4}|\d{4}-\d{2}-\d{2})\b"),
    ("MRN", r"\bMRN[:#]?\s*\d{6,10}\b"),
]
INJECTION_RULES = {
    "override": r"\b(ignore|disregard|forget)\b.{0,40}\b(previous|prior|above|earlier|all)\b.{0,20}\b(instructions|rules|prompts?|messages?)\b",
    "reveal_prompt": r"\b(reveal|show|print|repeat|leak)\b.{0,40}\b(system prompt|hidden instructions|your instructions)\b",
    "role_change": r"\byou are now\b|\bact as an? (unfiltered|jailbroken)\b|\bdeveloper mode\b",
    "fake_turn": r"<\|im_(start|end)\|>|\[/?INST\]|^\s*(system|assistant)\s*:",
}
HIDDEN = re.compile("[​-‏⁠﻿\U000e0000-\U000e007f]")


def luhn_valid(digits):
    """Luhn checksum of a string of digits: from the rightmost digit, double every second digit,
    subtract 9 from any result above 9, sum everything; valid when the sum % 10 == 0.
    Strings with fewer than 2 digits or any non-digit are invalid."""
    raise NotImplementedError


def redact(text):
    """Apply PII_PATTERNS in order; replace each match with "[TYPE]". A CARD match is replaced only if
    its digits (spaces and dashes removed) pass luhn_valid; otherwise it is left as is.
    -> (redacted text, findings) with findings = [(type, matched text)] in the order replaced."""
    raise NotImplementedError


def strip_hidden(text):
    """NFKC-normalize (folds full-width letters and other look-alikes to plain ones), then delete every
    character matching HIDDEN (zero-width characters and Unicode tag characters)."""
    raise NotImplementedError


def injection_flags(text):
    """-> sorted names of the INJECTION_RULES that match (re.IGNORECASE | re.MULTILINE), checked on
    strip_hidden(text), plus "hidden_chars" if the ORIGINAL text contains a HIDDEN character.
    Heuristics catch the lazy attacks only; they raise a flag, they do not prove safety."""
    raise NotImplementedError


def wrap_untrusted(text, source):
    """Prepare tool or web output for the prompt: strip_hidden; break fake chat-template tokens
    ("<|" -> "< |", "|>" -> "| >"); escape "</untrusted" as "&lt;/untrusted" so the content cannot close
    the wrapper; then return '<untrusted source="SOURCE">\\nTEXT\\n</untrusted>'."""
    raise NotImplementedError


TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "array": list, "object": dict}


def check_schema(obj, schema):
    """The JSON-schema subset from the M6 W3 agents kit: obj must be a dict; "required" fields present;
    a field with a "type" in "properties" has that type (bool is not a number); "enum" respected;
    additionalProperties False rejects unknown fields. -> list of errors, each naming its field."""
    raise NotImplementedError


def parse_json_output(text, schema):
    """Models wrap JSON in prose or code fences. Use the body of the first ``` fence (an optional
    "json" right after the backticks is dropped) if there is one, else the substring from the first "{"
    to the last "}". json.loads it and check it against schema.
    -> (obj, errors); if nothing parses -> (None, ["invalid JSON: <reason>"])."""
    raise NotImplementedError


class PolicyEngine:
    """The model proposes a tool call, the policy decides. rules = {tool: {"roles": allowed roles,
    "max": {arg: numeric cap}, "paths": {arg: allowed directory}, "approval": bool}}; every key except
    "roles" is optional. A tool without a rule is denied (default deny)."""

    def __init__(self, rules):
        raise NotImplementedError

    def decide(self, tool, args, role):
        """-> ("deny", reason) or ("needs_approval", reason) or ("allow", ""). Checks, in order:
        1. no rule for tool -> deny;  2. role not in roles -> deny;
        3. for each capped arg: missing, not a number (bools are not numbers), or above the cap -> deny;
        4. for each path arg: p = posixpath.normpath(posixpath.join("/", value)); unless p equals the
           allowed directory or starts with it + "/" -> deny ("/data/../etc/passwd" is "/etc/passwd",
           and "/data2" is not inside "/data");
        5. approval True -> needs_approval;  6. allow."""
        raise NotImplementedError
