"""The shoot-out: train TinyGPT five times (one per positional encoding) on the same data, seed and budget,
then evaluate each at the training length and at 2x and 4x that length. Needs your finished pe.py.

    python train_compare.py                      # tiny Shakespeare, about 10 min on a laptop CPU, 2 min on a GPU
    python train_compare.py --steps 300 --dim 64 # a 2-minute smoke run
    python train_compare.py --data my_text.txt   # any UTF-8 text file (character-level)

Prints a markdown table (validation loss, lower is better; "n/a" where the variant cannot run) and saves
loss_by_position.png if matplotlib is installed: loss averaged over buckets of positions at 4x the training
length. Rows "rope + PI" and "rope + NTK" are the RoPE model evaluated with position interpolation or the
NTK-aware base, without any retraining.
"""
import argparse
import math
import os
import time
import urllib.request

import torch
import torch.nn.functional as F

import pe as P

URL = "https://raw.githubusercontent.com/karpathy/char-rnn/master/data/tinyshakespeare/input.txt"


def load_text(path):
    if path is None:
        path = "tinyshakespeare.txt"
        if not os.path.exists(path):
            print("downloading tiny Shakespeare ...")
            urllib.request.urlretrieve(URL, path)
    with open(path, encoding="utf-8") as f:
        return f.read()


def batches(data, T, B, gen):
    ix = torch.randint(0, len(data) - T - 1, (B,), generator=gen)
    x = torch.stack([data[i:i + T] for i in ix])
    y = torch.stack([data[i + 1:i + T + 1] for i in ix])
    return x, y


@torch.no_grad()
def eval_loss(model, data, T, n_batches, B, device, per_pos=False):
    """Mean next-token loss over fixed windows of length T. per_pos: also the loss at every position."""
    model.eval()
    gen = torch.Generator().manual_seed(1234)
    tot, pos = 0.0, torch.zeros(T)
    for _ in range(n_batches):
        x, y = batches(data, T, B, gen)
        logits = model(x.to(device))
        l = F.cross_entropy(logits.flatten(0, 1), y.to(device).flatten(), reduction="none").view(B, T).cpu()
        tot += l.mean().item()
        pos += l.mean(0)
    model.train()
    return (tot / n_batches, pos / n_batches) if per_pos else tot / n_batches


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=None)
    ap.add_argument("--ctx", type=int, default=256, help="training context length")
    ap.add_argument("--steps", type=int, default=1500)
    ap.add_argument("--batch", type=int, default=32)
    ap.add_argument("--dim", type=int, default=128)
    ap.add_argument("--layers", type=int, default=4)
    ap.add_argument("--heads", type=int, default=4)
    ap.add_argument("--lr", type=float, default=1e-3)
    ap.add_argument("--eval-batches", type=int, default=8)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--variants", default=",".join(P.POS))
    a = ap.parse_args()
    device = "cuda" if torch.cuda.is_available() else "cpu"

    text = load_text(a.data)
    chars = sorted(set(text))
    stoi = {c: i for i, c in enumerate(chars)}
    data = torch.tensor([stoi[c] for c in text], dtype=torch.long)
    n = int(0.9 * len(data))
    train, val = data[:n], data[n:]
    lens = [a.ctx, 2 * a.ctx, 4 * a.ctx]
    print(f"{len(text):,} characters, vocab {len(chars)}, device {device}, train context {a.ctx}, eval at {lens}")

    rows, curves = [], {}
    for pos in a.variants.split(","):
        torch.manual_seed(a.seed)
        model = P.TinyGPT(len(chars), a.dim, a.heads, a.layers, max_T=a.ctx, pos=pos).to(device)
        opt = torch.optim.AdamW(model.parameters(), lr=a.lr, weight_decay=0.1)
        gen = torch.Generator().manual_seed(a.seed)
        t0 = time.time()
        for step in range(a.steps):
            lr = a.lr * min(1.0, (step + 1) / 100) * 0.5 * (1 + math.cos(math.pi * step / a.steps))
            for g in opt.param_groups:
                g["lr"] = lr
            x, y = batches(train, a.ctx, a.batch, gen)
            loss = F.cross_entropy(model(x.to(device)).flatten(0, 1), y.to(device).flatten())
            opt.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            opt.step()
            if step % max(1, a.steps // 5) == 0 or step == a.steps - 1:
                print(f"  {pos:10s} step {step:5d}  train loss {loss.item():.3f}")
        print(f"  {pos} trained in {time.time() - t0:.0f}s")

        def evaluate(name, setup=None):
            cells = []
            for L in lens:
                if setup:
                    setup(L)
                try:
                    if L == lens[-1]:
                        v, per = eval_loss(model, val, L, a.eval_batches, max(1, a.batch // 4), device, per_pos=True)
                        curves[name] = per
                    else:
                        v = eval_loss(model, val, L, a.eval_batches, max(1, a.batch // 4), device)
                    cells.append(f"{v:.3f}")
                except ValueError:
                    cells.append("n/a")
            rows.append((name, cells))

        evaluate(pos)
        if pos == "rope":
            hd = a.dim // a.heads
            evaluate("rope + PI", lambda L: model.set_rope(base=10000.0, scale=max(1.0, L / a.ctx)))
            evaluate("rope + NTK", lambda L: model.set_rope(base=P.ntk_base(10000.0, hd, max(1.0, L / a.ctx)), scale=1.0))
            model.set_rope(base=10000.0, scale=1.0)

    print("\n| variant | " + " | ".join(f"val loss @ {L}" for L in lens) + " |")
    print("|---|" + "---|" * len(lens))
    for name, cells in rows:
        print(f"| {name} | " + " | ".join(cells) + " |")

    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        print("\n(matplotlib not installed: skipping loss_by_position.png)")
        return
    L, bucket = lens[-1], max(1, lens[-1] // 32)
    fig, ax = plt.subplots(figsize=(8, 4.5))
    for name, per in curves.items():
        b = per[: L // bucket * bucket].view(-1, bucket).mean(1)
        ax.plot((torch.arange(len(b)) * bucket + bucket / 2).numpy(), b.numpy(), label=name)
    ax.axvline(a.ctx, color="gray", ls="--", lw=1)
    ax.text(a.ctx, ax.get_ylim()[1], " training length", va="top", fontsize=9, color="gray")
    ax.set_xlabel("position in the window")
    ax.set_ylabel("validation loss")
    ax.set_title(f"Loss by position at {L} tokens (trained at {a.ctx})")
    ax.legend()
    fig.tight_layout()
    fig.savefig("loss_by_position.png", dpi=150)
    print("\nsaved loss_by_position.png")


if __name__ == "__main__":
    main()
