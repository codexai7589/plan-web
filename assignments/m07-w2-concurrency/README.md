# M7 W2 applied track: concurrency and profiling

Serving systems, data loaders and eval harnesses are concurrent programs, and practical rounds
(Anthropic's especially) ask you to write them live: "make this crawler concurrent but polite",
"why does this deadlock", "turn these profiler samples into a trace". Standard library only:

1. `BoundedBlockingQueue` from a `threading.Condition`: producers block when full, consumers when
   empty (the core of every data loader and request queue).
2. `parallel_map` on a thread pool: input order kept, exceptions propagated.
3. `transfer` between accounts with per-account locks and **lock ordering**, so opposing
   transfers can't deadlock.
4. `crawl`: an asyncio crawler with a **semaphore**-bounded number of in-flight fetches, dedup,
   a same-host filter, a page budget and failure isolation. The test measures your peak concurrency.
5. `gather_with_timeout`: per-task timeouts with cancellation.
6. `samples_to_trace`: turn sampled call stacks into start/end events (what a sampling profiler's
   flame chart is built from), including recursion.

Then explain out loud: the GIL, and when threads still help (I/O, NumPy/PyTorch releasing it);
threads vs processes vs asyncio for CPU-bound tokenization, network calls and GPU feeding.

Watch: Corey Schafer's threading and asyncio tutorials, ArjanCodes on asyncio, and Hello
Interview's "Concurrency in low-level design interviews".

`pytest -q`. Requirements: `pytest`.
