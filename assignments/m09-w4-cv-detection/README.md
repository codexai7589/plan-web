# M9 W4 applied track: object detection

Computer-vision rounds still ask for detection: write IoU and NMS on a whiteboard, explain mAP, and say
why a training run diverged. This kit is everything in a detector except the backbone:

1. `box_iou`: the (N, M) IoU matrix, vectorised. Touching boxes have IoU 0.
2. `nms` + `batched_nms`: greedy suppression, and the per-class version (a dog box never removes a cat
   box). The tests check the three properties that define greedy NMS, not one hand-picked output.
3. `match_detections`: by score, each prediction takes the best *unused* ground truth. A second box on
   an object that is already found is a false positive. That rule is why NMS matters for mAP.
4. `average_precision` + `mean_ap`: all-point interpolated AP (the precision envelope), pooled over
   images per class, averaged over classes. COCO's mAP@[.5:.95] is this averaged over 10 IoU thresholds.
5. `letterbox`, `to_letterbox`, `from_letterbox`: resize without distortion, pad, and map predictions
   back to the original image. Forgetting the inverse is the most common "my boxes are shifted" bug.
6. `sigmoid_focal_loss`: RetinaNet's fix for 100,000 easy background anchors. With gamma 0 and no alpha
   it is exactly BCE.
7. `clip_grad_norm`: one *global* norm over all parameters. Clipping each tensor on its own changes the
   direction of the update; the global version only shortens it. The tests compare with
   `torch.nn.utils.clip_grad_norm_`.

Then train a real detector: fine-tune a small YOLO or DETR-family model on a small dataset (e.g. 300
labelled images from a public set), report mAP@0.5 and mAP@[.5:.95] with your own `mean_ap` and check it
against `pycocotools` or `torchmetrics`, and plot precision-recall per class. Then explain anchor-based
vs anchor-free heads, what DETR's Hungarian matching replaces (anchors and NMS), and how you would pick
the confidence threshold for a product that cares more about missed objects than false alarms.

Read alongside: Redmon et al. 2016 (YOLO), Lin et al. 2017 (focal loss, RetinaNet), Carion et al. 2020
(DETR), Everingham et al. 2010 (PASCAL VOC), Pascanu et al. 2013 (gradient clipping).

`pytest -q`. Requirements: `numpy`, `torch`, `pytest`.
