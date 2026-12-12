# M3 W3 applied track: bug hunt

`gpt_train.py` is a small GPT training toolkit: causal mask, attention, LayerNorm, target shifting,
the LM loss with padding, a warmup + cosine schedule, AdamW parameter groups, a train step, an eval
loop and top-k sampling. **14 bugs hide in its 10 functions.** Every docstring is correct; the code
is not. None of the bugs crash. Each one gives a loss curve that looks almost fine.

This is the "here is some broken ML code, find what's wrong" round that research-engineer loops use
(OpenAI and Anthropic in particular), and the debugging skill you need for this week's pretraining run.

Rules:

1. **Read before you run.** For each function, say out loud what every tensor's shape and meaning should be.
2. Then run `pytest -q`. The tests tell you *which* functions are wrong, never *where*.
3. Make the smallest fix, not a rewrite.
4. For every bug, write one line in `BUGS.md`: the symptom it would cause in a real training run
   (for example: "the loss drops to ~0 in 200 steps because the model can see the next token").

Set a 45-minute timer the first time. Afterwards, plant three bugs of your own in your Month 3 GPT,
give the file to a friend or to the tutor, and see how long they take.

Watch: Stanford CS229 Lecture 12 (Andrew Ng, "Debugging ML Models and Error Analysis") and Josh Tobin's
troubleshooting talk, and re-read Karpathy's "A Recipe for Training Neural Networks".

`pytest -q`. Requirements: `torch`, `pytest`.
