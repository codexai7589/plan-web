# M2 W3 applied track: classical ML from scratch

Many ML-engineer loops still open with classical ML, and gradient-boosted trees are still the
baseline to beat on tabular data. Build the whole toolbox in NumPy:

1. `gini`, `entropy`, `best_split`, `DecisionTree` (CART). An unlimited tree memorizes label noise,
   and the tests show it.
2. `RandomForest`: bootstrap rows plus random feature subsets. On noisy data it beats a single tree by
   a wide margin: variance reduction you can measure.
3. `fit_stump` + `GradientBoostingRegressor`: least-squares boosting is gradient descent in function
   space. The training loss never goes up.
4. Metrics for imbalanced problems: `confusion`, `precision_recall_f1`, `roc_auc` (rank-based, handles
   ties) and `average_precision`. With 2% positives, the tests show ROC-AUC above 0.9 while AP is below 0.5.
5. `kfold_indices` and `smote`. Oversample inside each training fold only, never before the split;
   oversampling first leaks synthetic copies of validation points.
6. `welch_t` and `chi2_independence`: the two tests behind "is this difference real?".

Then compare with scikit-learn: `DecisionTreeClassifier`, `RandomForestClassifier`,
`GradientBoostingRegressor`, `RandomizedSearchCV` over depth and number of trees, and XGBoost on a real
tabular dataset (e.g. credit-card fraud or adult income). Report PR-AUC with 5-fold CV. Write down
what L1, mutual information, permutation importance and SHAP each tell you about features, and how
target leakage shows up.

Read alongside: Breiman 2001 (random forests), Friedman 2001 (gradient boosting), Chen & Guestrin 2016
(XGBoost), Chawla et al. 2002 (SMOTE), and Saito & Rehmsmeier 2015 (PR vs ROC on imbalanced data).

`pytest -q`. Requirements: `numpy`, `pytest`.
