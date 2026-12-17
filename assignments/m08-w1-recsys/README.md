# M8 W1 applied track: recommender systems from scratch

Meta's ML design rounds are mostly ranking and recommendation (feed, ads, reels, people you may know),
and Google's include YouTube and Search ranking. All of them use one funnel: **retrieve** thousands of
candidates → **rank** them with a calibrated model → **re-rank** for diversity and rules → measure
offline and in A/B tests. This kit builds each stage's core math in NumPy:

1. **Retrieval:** matrix factorization by ALS (each step is a ridge regression), popularity^0.75
   negative sampling, the **two-tower in-batch softmax** with hand-written gradients and the logQ
   correction, and BPR (which is Bradley–Terry again: the same loss as your reward model and DPO).
2. **Ranking:** the hashing trick, DLRM-style pairwise dot-product feature interactions, Meta's
   **normalized entropy** and calibration, and position-bias correction with inverse propensity scoring.
3. **Re-ranking and evaluation:** MMR diversity and graded nDCG.

Then do the "Recommendation feed", "Ads click-through prediction" and "People you may know" design drills on the Drills page, using your numbers:
what NE improvement would you ship? How would you detect a calibration drift?

Watch: the RecSys 2022 tutorial on training and deploying multi-stage recommenders (the deep one),
ritvikmath on collaborative filtering, the YouTube DNN RecSys talk (Covington et al. 2016), the two-tower
interview explainer, and full mock interviews (YouTube recommendations, news feed).
Read: Covington et al. 2016; Yi et al. 2019 (sampling-bias-corrected two-tower); Naumov et al. 2019 (DLRM);
He et al. 2014 (practical lessons from predicting clicks on ads at Facebook, where NE comes from).

`pytest -q`. Requirements: `numpy`, `pytest`.
