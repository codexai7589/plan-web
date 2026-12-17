# M8 W3: CLIP's contrastive loss

CLIP (Radford et al., 2021) trains an image encoder and a text encoder so that matching pairs have
the highest cosine similarity in the batch:

1. `clip_loss`: symmetric InfoNCE (image→text and text→image cross-entropy) with a learnable log
   temperature, clamped at a scale of 100 as in the paper. The tests check it against the term-by-term
   definition, check the ln B baseline, and check that the clamped temperature gets no gradient.
2. `zero_shot_classify`: pick the class whose text embedding is closest, with no training on the classes.
3. `retrieval_recall_at_k`: the standard retrieval metric.

The last test trains two linear "encoders" on synthetic pairs until retrieval works. Then do it for real:
a tiny CLIP on Flickr8k (a small ViT or ResNet plus a small text transformer), with the zero-shot and
retrieval numbers reported with error bars (M6 W4).

`pytest -q`. Requirements: `torch`, `pytest`.
