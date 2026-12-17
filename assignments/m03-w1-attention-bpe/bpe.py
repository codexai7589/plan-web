"""M3 W1: byte-level BPE (no regex pre-split needed). Token ids 0..255 are raw bytes."""


def get_stats(ids):
    """ids: list[int] -> dict {(a, b): count} of consecutive pairs."""
    raise NotImplementedError


def merge(ids, pair, new_id):
    """Replace every non-overlapping occurrence of `pair` (left to right) with new_id. -> new list."""
    raise NotImplementedError


class BPETokenizer:
    def __init__(self):
        self.merges = {}   # (a, b) -> new_id, in creation order
        self.vocab = {i: bytes([i]) for i in range(256)}  # id -> bytes

    def train(self, text, vocab_size):
        """Repeatedly merge the most frequent pair (ties: the pair that appears first in the dict
        iteration order of get_stats) until len(vocab) == vocab_size."""
        raise NotImplementedError

    def encode(self, text):
        """str -> list[int]. Apply merges in the order they were learned."""
        raise NotImplementedError

    def decode(self, ids):
        """list[int] -> str (utf-8, errors='replace')."""
        raise NotImplementedError
