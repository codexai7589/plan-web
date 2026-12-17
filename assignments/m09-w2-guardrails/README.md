# M9 W2 applied track: guardrails for LLM apps

Interviewers ask how you would stop a model from leaking PHI, obeying a web page, or running a
destructive tool. The answer is layers of plain code, each with tests:

1. `luhn_valid` + `redact`: typed placeholders for emails, SSNs, Luhn-valid cards, phones, dates and MRNs.
   Redact before text reaches the model, the logs or the eval set. Know the limit: names need an NER
   model, and regexes miss them.
2. `strip_hidden` + `injection_flags`: NFKC normalization (full-width letters), zero-width and Unicode
   tag characters, and heuristic rules for "ignore previous instructions", prompt extraction, role
   changes and fake chat-template turns. Heuristics raise flags; they are never proof of safety.
3. `wrap_untrusted`: tool and web output enters the prompt as clearly delimited data that cannot close
   its own wrapper or fake a system turn.
4. `parse_json_output` + `check_schema`: pull JSON out of prose or code fences, then validate it before
   any code acts on it.
5. `PolicyEngine`: **the model proposes, the policy decides**. Default deny, role allowlists, numeric caps,
   a path sandbox that survives `../`, and human approval for destructive actions. This is least
   privilege for agents.

Then put the layers in front of your M7 W4 service and red-team it with 30 attacks: direct, indirect
(through a retrieved document), encoded (base64, full-width) and multi-turn. Report the block rate and
the false-positive rate on 100 benign prompts. Add one model-based classifier (e.g. Llama Guard) and
compare. Write the HIPAA-aware RAG design: where de-identification happens, what goes in the audit log,
and why access control has to filter retrieval before ranking, not after.

Read alongside: the OWASP Top 10 for LLM Applications, Greshake et al. 2023 (indirect prompt injection),
the HHS guidance on HIPAA de-identification (Safe Harbor vs. Expert Determination), and Microsoft Presidio's docs.

`pytest -q`. Requirements: `pytest` (standard library only).
