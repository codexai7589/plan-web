"""M7 W3: quantization (PyTorch). All quantized tensors are torch.int8."""
import torch


def absmax_quantize(x):
    """Symmetric per-tensor: scale = max|x| / 127, q = round(x / scale) in [-127, 127]. -> (q, scale)."""
    raise NotImplementedError


def dequantize(q, scale, zero_point=0):
    """-> float tensor (q - zero_point) * scale. scale/zero_point may be tensors that broadcast."""
    raise NotImplementedError


def zeropoint_quantize(x):
    """Asymmetric per-tensor onto [-128, 127]: scale = (max - min) / 255,
    zero_point = round(-128 - min / scale), q = clamp(round(x / scale) + zero_point, -128, 127).
    -> (q, scale, zero_point)."""
    raise NotImplementedError


def absmax_per_channel(W):
    """W (out, in): one scale per output row. -> (q (out, in), scales (out, 1))."""
    raise NotImplementedError


def int4_group_quantize(W, group_size=128):
    """W (out, in), in % group_size == 0. Symmetric per group of `group_size` consecutive inputs:
    scale = max|group| / 7, q in [-8, 7] stored in int8. -> (q (out, in), scales (out, in // group_size))."""
    raise NotImplementedError


def int4_group_dequantize(q, scales, group_size=128):
    """-> float (out, in)."""
    raise NotImplementedError
