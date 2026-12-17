"""M7 W3: a paged KV cache (vLLM, Kwon et al. 2023: "PagedAttention"), in NumPy.

Physical memory is a pool of fixed-size blocks. Each sequence owns a block table: the list of block ids
that hold its tokens in order. Blocks are reference-counted so sequences can share them (parallel
sampling, beam search) and are copied only when a shared block is written to (copy-on-write).
"""
import numpy as np


class BlockAllocator:
    """Hands out block ids 0 .. n_blocks - 1 and counts how many block tables use each one."""

    def __init__(self, n_blocks):
        """All n_blocks blocks start free, with ref count 0."""
        raise NotImplementedError

    @property
    def n_free(self):
        """Number of blocks no sequence is using."""
        raise NotImplementedError

    def allocate(self):
        """Take a free block and give it ref count 1. Raise MemoryError when none is left."""
        raise NotImplementedError

    def incref(self, b):
        """One more block table uses block b."""
        raise NotImplementedError

    def decref(self, b):
        """One block table stopped using block b; at ref count 0 the block is free again."""
        raise NotImplementedError

    def refcount(self, b):
        """How many block tables use block b (0 means free)."""
        raise NotImplementedError


class PagedKVCache:
    """K and V storage of shape (n_blocks, block_size, n_heads, head_dim) plus one block table per sequence."""

    def __init__(self, n_blocks, block_size, n_heads, head_dim):
        """Attributes the tests read: block_size; alloc (a BlockAllocator over n_blocks blocks);
        k and v (zero arrays of shape (n_blocks, block_size, n_heads, head_dim));
        tables (dict: seq_id -> list of block ids); lengths (dict: seq_id -> number of tokens)."""
        raise NotImplementedError

    def add_sequence(self, seq_id):
        """Start an empty sequence (no blocks yet)."""
        raise NotImplementedError

    def append(self, seq_id, k, v):
        """Store one token's k and v (each (n_heads, head_dim)). Allocate a new block when the last one is
        full (or there is none). If the last block is shared with another sequence, copy it to a new block
        first (copy-on-write) so the other sequence never sees this write."""
        raise NotImplementedError

    def gather(self, seq_id):
        """-> (K, V), each (length, n_heads, head_dim), the sequence's tokens in order."""
        raise NotImplementedError

    def free_sequence(self, seq_id):
        """Drop the sequence and release (decref) all of its blocks."""
        raise NotImplementedError

    def fork(self, src, dst):
        """Make dst a copy of src that shares all of src's blocks (no data is copied)."""
        raise NotImplementedError

    def slot_mapping(self, seq_id):
        """-> int array (length,): the flat slot block * block_size + offset of every token, the index an
        attention kernel uses into the storage viewed as (n_blocks * block_size, n_heads, head_dim)."""
        raise NotImplementedError


def paged_attention(q, cache, seq_id):
    """One decoding query q (n_heads, head_dim) attends over every cached token of seq_id:
    softmax(q · K^T / sqrt(head_dim)) · V per head. Read K and V one block at a time through the block table
    and combine the blocks with an online softmax (running max, running sum, rescaled accumulator), as the
    vLLM kernel does, without gathering the whole sequence. -> (n_heads, head_dim)."""
    raise NotImplementedError
