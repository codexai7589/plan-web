# M6 W1 applied track: decoding strategies

Next week GRPO samples G completions per prompt, and every product you build exposes these knobs.
Here a "model" is any function `prefix -> next-token logits`, so the tests can build traps on purpose:

1. `greedy` and `beam_search`, with finished hypotheses and a length penalty. The tests prove a wide
   beam is exhaustive search, show a trap where greedy loses, and show how `alpha` changes the winner.
2. Logit processors: temperature (with `t = 0` as greedy), **min-p** (a cut that adapts to the
   model's confidence), CTRL repetition penalty, and OpenAI frequency/presence penalties.
3. `sample`: draw from the processed distribution; the tests check the frequencies.
4. **Structured outputs**: `DFA` + `constrained_greedy`. This is how JSON mode, regex and grammar
   constraints work (Outlines, XGrammar): mask every token the automaton forbids. The tests use a
   model that loves junk tokens, and the output still parses.

Then measure on your own GPT: for 50 prompts compare greedy, beam 4, temperature 0.7 + top-p 0.9, and
min-p 0.1 at temperature 1.0 and 1.5. Report repetition (distinct-2) and perplexity under a larger model.
Explain in one paragraph why beam search is good for translation and bad for open-ended chat.

Read alongside: Holtzman et al. 2019 (nucleus sampling, "The Curious Case of Neural Text Degeneration"),
Nguyen et al. 2024 (min-p), Keskar et al. 2019 (CTRL, the repetition penalty), Willard & Louf 2023
(Outlines: efficient guided generation).

`pytest -q`. Requirements: `numpy`, `pytest`.
