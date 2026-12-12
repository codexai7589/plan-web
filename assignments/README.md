# Starter kits

Each folder has:

- `README.md`: what to build and how to run it
- a starter module: function signatures + docstrings with shapes. **No solutions.** Every function raises `NotImplementedError`.
- `test_*.py`: pytest tests that check your code against PyTorch / NumPy references or hand-computed numbers.

One exception: `m03-w3-bug-hunt` ships complete-looking code with 14 planted bugs instead of stubs. Your job there is to find and fix them.

How to use one:

```bash
cp -r assignments/m01-w2-linear-regression ~/from-scratch-ml/linreg
cd ~/from-scratch-ml/linreg
pip install numpy pytest          # + torch for kits that need it
pytest -q                         # everything fails at first: that's the starting line
```

Rules (from the plan):

1. Derive on paper first. Write the shapes.
2. Fill the TODOs from a blank mind. No copying, no AI-written code (the AI Tutor gives hints only).
3. Don't read the tests to reverse-engineer the answer before you try.
4. When green: do the "break it" experiments on the assignment page.
