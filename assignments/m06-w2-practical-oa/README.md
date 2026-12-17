# M6 W2 applied track: practical coding, OA style

Research-engineer loops at OpenAI and Anthropic test practical coding more than puzzles: a timed online
assessment where one problem grows over 4 levels (CodeSignal-style, ~90 minutes), and onsite rounds that
add requirements every 15 minutes. What they grade: correct code fast, clean structure that survives the
next level, and tests. This kit has four problems in that shape (standard library only):

1. `InMemoryDB`: set/get/delete → sorted scans → timestamps and TTLs (half-open windows) →
   backup and restore that re-anchors remaining TTLs. This is the classic 4-level OA.
2. `Spreadsheet`: formulas, propagation, and cycle detection that leaves the sheet unchanged.
3. `ListIterator` and `MultiFileIterator`: iterators you can checkpoint and resume (with
   JSON-serializable state), the way a data loader resumes after a preemption.
4. `CreditLedger`: expiring credits charged soonest-expiry-first, all-or-nothing.

How to practice:

- Timebox: 90 minutes for `InMemoryDB` all 4 levels on the first try; 45 for each of the others.
- Read only the next level's tests when the current level is green. Commit at every level.
- Afterwards, redo `InMemoryDB` from a blank file a week later, and aim for 60 minutes.

The Drills page has six more staged problems (bank ledger, LRU/LFU, rate limiter, tokenizer service,
job scheduler, file-system simulator) to do the same way.

`pytest -q`. Requirements: `pytest`.
