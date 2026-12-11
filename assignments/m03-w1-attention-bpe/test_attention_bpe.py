import torch
import torch.nn.functional as F

from attention import CausalSelfAttention, scaled_dot_product_attention
from bpe import BPETokenizer, get_stats, merge

TEXT = ("Once upon a time there was a little girl named Lily. She loved to play outside. "
        "One day, Lily saw a big red ball. Héllo wörld! 🤖 ") * 20


def test_get_stats_and_merge():
    ids = [1, 2, 3, 1, 2, 1, 2]
    st = get_stats(ids)
    assert st[(1, 2)] == 3 and st[(2, 3)] == 1 and st[(2, 1)] == 1 and st[(3, 1)] == 1
    assert merge(ids, (1, 2), 99) == [99, 3, 99, 99]
    assert merge([5, 5, 5], (5, 5), 7) == [7, 5]


def test_first_merge():
    tok = BPETokenizer()
    tok.train("aaabdaaabac", 257)
    assert tok.merges == {(97, 97): 256}


def test_roundtrip_and_compression():
    tok = BPETokenizer()
    tok.train(TEXT, 300)
    assert len(tok.vocab) == 300 and len(tok.merges) == 44
    for s in ["Lily saw a ball", "Héllo wörld! 🤖", "completely unseen text: zxqv 12345", ""]:
        assert tok.decode(tok.encode(s)) == s
    assert len(tok.encode(TEXT)) < 0.6 * len(TEXT.encode("utf-8"))


def test_sdpa_matches_torch():
    torch.manual_seed(0)
    q, k, v = (torch.randn(2, 3, 7, 8) for _ in range(3))
    for causal in (True, False):
        ref = F.scaled_dot_product_attention(q, k, v, is_causal=causal)
        assert torch.allclose(scaled_dot_product_attention(q, k, v, causal), ref, atol=1e-5)


def test_module_matches_reference():
    torch.manual_seed(0)
    B, T, C, H = 2, 9, 16, 4
    m = CausalSelfAttention(C, H)
    x = torch.randn(B, T, C)
    qkv = m.c_attn(x)
    q, k, v = qkv.split(C, dim=2)
    sh = lambda t: t.view(B, T, H, C // H).transpose(1, 2)
    y = F.scaled_dot_product_attention(sh(q), sh(k), sh(v), is_causal=True)
    ref = m.c_proj(y.transpose(1, 2).reshape(B, T, C))
    assert torch.allclose(m(x), ref, atol=1e-5)


def test_causality():
    torch.manual_seed(0)
    m = CausalSelfAttention(16, 4)
    x = torch.randn(1, 6, 16)
    y1 = m(x)
    x2 = x.clone(); x2[0, 4:] = torch.randn(2, 16)
    y2 = m(x2)
    assert torch.allclose(y1[0, :4], y2[0, :4], atol=1e-6), "future tokens leaked into the past"
