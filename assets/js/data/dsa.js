/* DSA track: ~170 problems in NeetCode-150 order, then Google/Meta company-tagged problems.
 * Format per problem: "Name|leetcode-slug|E/M/H".
 * Each problem gets a LeetCode link and a solution video that plays inside the site (dsa-videos.js:
 * NeetCode first, else take U forward or another clear walkthrough). The pattern lectures for each
 * week are in dsa-videos.js too (PLAN.dsaLearn).
 * Only free (non-premium) LeetCode problems are used.
 */
window.PLAN = window.PLAN || {};

PLAN.dsa = [
  { m: 0, w: 0, topic: "Warm-up (setup phase)", items: [
    "Running Sum of 1d Array|running-sum-of-1d-array|E", "Majority Element|majority-element|E", "Move Zeroes|move-zeroes|E",
    "Remove Duplicates from Sorted Array|remove-duplicates-from-sorted-array|E", "Is Subsequence|is-subsequence|E", "Reverse String|reverse-string|E",
    "Ransom Note|ransom-note|E", "Isomorphic Strings|isomorphic-strings|E", "Squares of a Sorted Array|squares-of-a-sorted-array|E",
    "Longest Common Prefix|longest-common-prefix|E" ] },

  { m: 1, w: 1, topic: "Arrays & hashing", items: [
    "Contains Duplicate|contains-duplicate|E", "Valid Anagram|valid-anagram|E", "Two Sum|two-sum|E",
    "Group Anagrams|group-anagrams|M", "Top K Frequent Elements|top-k-frequent-elements|M" ] },
  { m: 1, w: 2, topic: "Two pointers + sliding window", items: [
    "Valid Palindrome|valid-palindrome|E", "Two Sum II - Input Array Is Sorted|two-sum-ii-input-array-is-sorted|M", "3Sum|3sum|M",
    "Container With Most Water|container-with-most-water|M", "Best Time to Buy and Sell Stock|best-time-to-buy-and-sell-stock|E" ] },
  { m: 1, w: 3, topic: "Sliding window + stack", items: [
    "Longest Substring Without Repeating Characters|longest-substring-without-repeating-characters|M",
    "Longest Repeating Character Replacement|longest-repeating-character-replacement|M", "Permutation in String|permutation-in-string|M",
    "Valid Parentheses|valid-parentheses|E", "Min Stack|min-stack|M" ] },
  { m: 1, w: 4, topic: "Stack + review", items: [
    "Evaluate Reverse Polish Notation|evaluate-reverse-polish-notation|M", "Daily Temperatures|daily-temperatures|M", "Car Fleet|car-fleet|M",
    "Product of Array Except Self|product-of-array-except-self|M", "Longest Consecutive Sequence|longest-consecutive-sequence|M" ] },

  { m: 2, w: 1, topic: "Binary search", items: [
    "Binary Search|binary-search|E", "Search a 2D Matrix|search-a-2d-matrix|M", "Koko Eating Bananas|koko-eating-bananas|M",
    "Find Minimum in Rotated Sorted Array|find-minimum-in-rotated-sorted-array|M", "Search in Rotated Sorted Array|search-in-rotated-sorted-array|M" ] },
  { m: 2, w: 2, topic: "Binary search + linked list", items: [
    "Time Based Key-Value Store|time-based-key-value-store|M", "Median of Two Sorted Arrays|median-of-two-sorted-arrays|H",
    "Reverse Linked List|reverse-linked-list|E", "Merge Two Sorted Lists|merge-two-sorted-lists|E", "Linked List Cycle|linked-list-cycle|E" ] },
  { m: 2, w: 3, topic: "Linked list", items: [
    "Reorder List|reorder-list|M", "Remove Nth Node From End of List|remove-nth-node-from-end-of-list|M",
    "Copy List with Random Pointer|copy-list-with-random-pointer|M", "Add Two Numbers|add-two-numbers|M", "Find the Duplicate Number|find-the-duplicate-number|M" ] },
  { m: 2, w: 4, topic: "Linked list (hard) + review", items: [
    "LRU Cache|lru-cache|M", "Merge k Sorted Lists|merge-k-sorted-lists|H", "Reverse Nodes in k-Group|reverse-nodes-in-k-group|H",
    "Trapping Rain Water|trapping-rain-water|H", "Minimum Window Substring|minimum-window-substring|H" ] },

  { m: 3, w: 1, topic: "Trees (DFS)", items: [
    "Invert Binary Tree|invert-binary-tree|E", "Maximum Depth of Binary Tree|maximum-depth-of-binary-tree|E", "Diameter of Binary Tree|diameter-of-binary-tree|E",
    "Balanced Binary Tree|balanced-binary-tree|E", "Same Tree|same-tree|E" ] },
  { m: 3, w: 2, topic: "Trees (BFS, BST)", items: [
    "Subtree of Another Tree|subtree-of-another-tree|E", "Lowest Common Ancestor of a Binary Search Tree|lowest-common-ancestor-of-a-binary-search-tree|M",
    "Binary Tree Level Order Traversal|binary-tree-level-order-traversal|M", "Binary Tree Right Side View|binary-tree-right-side-view|M",
    "Count Good Nodes in Binary Tree|count-good-nodes-in-binary-tree|M" ] },
  { m: 3, w: 3, topic: "BST + heaps", items: [
    "Validate Binary Search Tree|validate-binary-search-tree|M", "Kth Smallest Element in a BST|kth-smallest-element-in-a-bst|M",
    "Kth Largest Element in a Stream|kth-largest-element-in-a-stream|E", "Last Stone Weight|last-stone-weight|E", "K Closest Points to Origin|k-closest-points-to-origin|M" ] },
  { m: 3, w: 4, topic: "Heaps + hard trees", items: [
    "Kth Largest Element in an Array|kth-largest-element-in-an-array|M", "Task Scheduler|task-scheduler|M", "Find Median from Data Stream|find-median-from-data-stream|H",
    "Construct Binary Tree from Preorder and Inorder Traversal|construct-binary-tree-from-preorder-and-inorder-traversal|M",
    "Binary Tree Maximum Path Sum|binary-tree-maximum-path-sum|H" ] },

  { m: 4, w: 1, topic: "Graphs: BFS/DFS on grids", items: [
    "Number of Islands|number-of-islands|M", "Max Area of Island|max-area-of-island|M", "Clone Graph|clone-graph|M",
    "Rotting Oranges|rotting-oranges|M", "Pacific Atlantic Water Flow|pacific-atlantic-water-flow|M" ] },
  { m: 4, w: 2, topic: "Graphs", items: [
    "Surrounded Regions|surrounded-regions|M", "Course Schedule|course-schedule|M", "Course Schedule II|course-schedule-ii|M",
    "Shortest Path in Binary Matrix|shortest-path-in-binary-matrix|M", "Word Ladder|word-ladder|H" ] },
  { m: 4, w: 3, topic: "Backtracking", items: [
    "Subsets|subsets|M", "Combination Sum|combination-sum|M", "Permutations|permutations|M", "Subsets II|subsets-ii|M", "Combination Sum II|combination-sum-ii|M" ] },
  { m: 4, w: 4, topic: "Backtracking", items: [
    "Word Search|word-search|M", "Palindrome Partitioning|palindrome-partitioning|M", "Letter Combinations of a Phone Number|letter-combinations-of-a-phone-number|M",
    "N-Queens|n-queens|H", "Generate Parentheses|generate-parentheses|M" ] },

  { m: 5, w: 1, topic: "DP 1D", items: [
    "Climbing Stairs|climbing-stairs|E", "Min Cost Climbing Stairs|min-cost-climbing-stairs|E", "House Robber|house-robber|M",
    "House Robber II|house-robber-ii|M", "Longest Palindromic Substring|longest-palindromic-substring|M" ] },
  { m: 5, w: 2, topic: "DP 1D", items: [
    "Palindromic Substrings|palindromic-substrings|M", "Decode Ways|decode-ways|M", "Coin Change|coin-change|M",
    "Maximum Product Subarray|maximum-product-subarray|M", "Word Break|word-break|M" ] },
  { m: 5, w: 3, topic: "DP 2D", items: [
    "Longest Increasing Subsequence|longest-increasing-subsequence|M", "Partition Equal Subset Sum|partition-equal-subset-sum|M", "Unique Paths|unique-paths|M",
    "Longest Common Subsequence|longest-common-subsequence|M", "Best Time to Buy and Sell Stock with Cooldown|best-time-to-buy-and-sell-stock-with-cooldown|M" ] },
  { m: 5, w: 4, topic: "DP 2D", items: [
    "Coin Change II|coin-change-ii|M", "Target Sum|target-sum|M", "Interleaving String|interleaving-string|M",
    "Edit Distance|edit-distance|M", "Longest Increasing Path in a Matrix|longest-increasing-path-in-a-matrix|H" ] },

  { m: 6, w: 1, topic: "DP 2D (hard)", items: [
    "Minimum Path Sum|minimum-path-sum|M", "Maximal Square|maximal-square|M", "Distinct Subsequences|distinct-subsequences|H",
    "Burst Balloons|burst-balloons|H", "Regular Expression Matching|regular-expression-matching|H" ] },
  { m: 6, w: 2, topic: "Advanced graphs: Dijkstra, MST, topo sort", items: [
    "Network Delay Time|network-delay-time|M", "Cheapest Flights Within K Stops|cheapest-flights-within-k-stops|M", "Min Cost to Connect All Points|min-cost-to-connect-all-points|M",
    "Swim in Rising Water|swim-in-rising-water|H", "Reconstruct Itinerary|reconstruct-itinerary|H" ] },
  { m: 6, w: 3, topic: "Union-find + graphs", items: [
    "Redundant Connection|redundant-connection|M", "Number of Provinces|number-of-provinces|M", "Accounts Merge|accounts-merge|M",
    "Path With Minimum Effort|path-with-minimum-effort|M", "Find Eventual Safe States|find-eventual-safe-states|M" ] },
  { m: 6, w: 4, topic: "Graphs review", items: [
    "Evaluate Division|evaluate-division|M", "Minimum Height Trees|minimum-height-trees|M", "Is Graph Bipartite?|is-graph-bipartite|M",
    "Open the Lock|open-the-lock|M", "Critical Connections in a Network|critical-connections-in-a-network|H" ] },

  { m: 7, w: 1, topic: "Intervals", items: [
    "Insert Interval|insert-interval|M", "Merge Intervals|merge-intervals|M", "Non-overlapping Intervals|non-overlapping-intervals|M" ] },
  { m: 7, w: 2, topic: "Tries", items: [
    "Implement Trie (Prefix Tree)|implement-trie-prefix-tree|M", "Design Add and Search Words Data Structure|design-add-and-search-words-data-structure|M", "Word Search II|word-search-ii|H" ] },
  { m: 7, w: 3, topic: "Greedy + math & geometry", items: [
    "Maximum Subarray|maximum-subarray|M", "Jump Game|jump-game|M", "Gas Station|gas-station|M",
    "Rotate Image|rotate-image|M", "Spiral Matrix|spiral-matrix|M", "Set Matrix Zeroes|set-matrix-zeroes|M",
    "Pow(x, n)|powx-n|M", "Multiply Strings|multiply-strings|M" ] },
  { m: 7, w: 4, topic: "Greedy + bit manipulation", items: [
    "Jump Game II|jump-game-ii|M", "Hand of Straights|hand-of-straights|M", "Partition Labels|partition-labels|M",
    "Single Number|single-number|E", "Number of 1 Bits|number-of-1-bits|E", "Counting Bits|counting-bits|E",
    "Reverse Bits|reverse-bits|E", "Missing Number|missing-number|E" ] },

  { m: 8, w: 1, topic: "Company-tagged (Meta-style, 2 in 45 min)", items: [
    "Minimum Remove to Make Valid Parentheses|minimum-remove-to-make-valid-parentheses|M", "Valid Palindrome II|valid-palindrome-ii|E",
    "Subarray Sum Equals K|subarray-sum-equals-k|M", "Lowest Common Ancestor of a Binary Tree|lowest-common-ancestor-of-a-binary-tree|M" ] },
  { m: 8, w: 2, topic: "Company-tagged mixed", items: [
    "Random Pick with Weight|random-pick-with-weight|M", "Basic Calculator II|basic-calculator-ii|M", "Simplify Path|simplify-path|M",
    "Vertical Order Traversal of a Binary Tree|vertical-order-traversal-of-a-binary-tree|H" ] },
  { m: 8, w: 3, topic: "Company-tagged (Google-style)", items: [
    "Snapshot Array|snapshot-array|M", "Stock Price Fluctuation|stock-price-fluctuation|M",
    "Step-By-Step Directions From a Binary Tree Node to Another|step-by-step-directions-from-a-binary-tree-node-to-another|M", "Detonate the Maximum Bombs|detonate-the-maximum-bombs|M" ] },
  { m: 8, w: 4, topic: "Company-tagged mixed + math & bit tricks", items: [
    "Range Sum Query 2D - Immutable|range-sum-query-2d-immutable|M", "Insert Delete GetRandom O(1)|insert-delete-getrandom-o1|M", "Sliding Window Maximum|sliding-window-maximum|H",
    "Sum of Two Integers|sum-of-two-integers|M", "Reverse Integer|reverse-integer|M", "Happy Number|happy-number|E", "Plus One|plus-one|E", "Detect Squares|detect-squares|M" ] },

  { m: 9, w: 1, topic: "Company-tagged + mocks", items: [
    "Largest Rectangle in Histogram|largest-rectangle-in-histogram|H", "Serialize and Deserialize Binary Tree|serialize-and-deserialize-binary-tree|H",
    "Design Twitter|design-twitter|M", "Word Break II|word-break-ii|H", "Longest Valid Parentheses|longest-valid-parentheses|H" ] },
  { m: 9, w: 2, topic: "Company-tagged + mocks", items: [
    "Car Pooling|car-pooling|M", "My Calendar I|my-calendar-i|M", "Making A Large Island|making-a-large-island|H",
    "Exclusive Time of Functions|exclusive-time-of-functions|M", "Interval List Intersections|interval-list-intersections|M" ] },
  { m: 10, w: 1, topic: "Company-tagged + mocks", items: [
    "Diagonal Traverse|diagonal-traverse|M", "Top K Frequent Words|top-k-frequent-words|M", "Minimum Interval to Include Each Query|minimum-interval-to-include-each-query|H",
    "Sliding Window Median|sliding-window-median|H", "LFU Cache|lfu-cache|H" ] },
  { m: 10, w: 2, topic: "Company-tagged + mocks", items: [
    "Continuous Subarray Sum|continuous-subarray-sum|M", "Next Permutation|next-permutation|M", "Text Justification|text-justification|H",
    "Remove Invalid Parentheses|remove-invalid-parentheses|H", "Kth Smallest Element in a Sorted Matrix|kth-smallest-element-in-a-sorted-matrix|M" ] },
];

/* Pattern templates: write these on Anki cards (the pattern, not the solution). */
PLAN.patterns = [
  { p: "Hashing", when: "Need O(1) lookup / counting / grouping", tpl: "seen = {} ; for x in arr: check complement/key in seen, then insert. Group by a canonical key (sorted string, count tuple)." },
  { p: "Two pointers", when: "Sorted array, pairs/triplets, palindromes, in-place partition", tpl: "l, r = 0, n-1; while l < r: move the pointer that can only improve the answer." },
  { p: "Sliding window", when: "Longest/shortest contiguous subarray/substring with a constraint", tpl: "for r in range(n): add a[r]; while window invalid: remove a[l]; l += 1; update answer." },
  { p: "Monotonic stack", when: "Next greater/smaller element, spans, histograms", tpl: "for i, x in enumerate(a): while stack and a[stack[-1]] < x: resolve stack.pop() with i; push i." },
  { p: "Binary search on answer", when: "Monotone predicate ok(x); minimize/maximize x", tpl: "lo, hi = bounds; while lo < hi: mid = (lo+hi)//2; if ok(mid): hi = mid else lo = mid+1." },
  { p: "Fast/slow pointers", when: "Linked list cycle, middle, kth from end", tpl: "slow = fast = head; while fast and fast.next: slow = slow.next; fast = fast.next.next." },
  { p: "Tree DFS (return info up)", when: "Heights, diameters, path sums, validation", tpl: "def dfs(node) -> info: if not node: base; L, R = dfs(left), dfs(right); update global; return combine(L, R)." },
  { p: "BFS (levels / shortest path, unweighted)", when: "Level order, grid shortest path, multi-source spread", tpl: "q = deque(sources); seen = set(sources); while q: for _ in range(len(q)): pop, expand neighbours." },
  { p: "Heap / top-k", when: "k largest/smallest, streaming median, scheduling", tpl: "min-heap of size k: push, pop when len > k. Two heaps for the median." },
  { p: "Topological sort", when: "Dependencies / prerequisites / ordering", tpl: "indegree counts; queue of indegree-0 nodes; pop, append to order, decrement neighbours. Cycle if len(order) < n." },
  { p: "Backtracking", when: "Enumerate subsets/permutations/combinations/boards", tpl: "def bt(i, path): if done: record copy; for choice: make choice; bt(next, path); undo choice." },
  { p: "DP 1D", when: "Answer at i depends on a few previous answers", tpl: "Define dp[i] in words first. Recurrence. Base cases. Order of iteration. Then compress space." },
  { p: "DP 2D (strings/grids/knapsack)", when: "Two sequences, grid paths, capacity", tpl: "dp[i][j] = best using prefix i of A and prefix j of B (or capacity j). Fill row by row." },
  { p: "Dijkstra", when: "Shortest path with non-negative weights", tpl: "dist = {src: 0}; heap = [(0, src)]; pop (d, u); skip if stale; relax edges, push." },
  { p: "Union-find", when: "Connectivity, cycles in undirected graphs, merging groups", tpl: "parent[i] = i; find with path compression; union by rank/size; count components." },
  { p: "Intervals", when: "Merging, inserting, overlap counting", tpl: "Sort by start (or end for greedy max non-overlap); sweep and compare with the last kept interval." },
  { p: "Trie", when: "Prefix queries, word dictionaries, word search on boards", tpl: "Node = {children: {}, end: False}; insert walks/creates; search walks; DFS for wildcards." },
  { p: "Bit manipulation", when: "XOR tricks, counting bits, subsets as masks", tpl: "x & (x-1) drops lowest set bit; a ^ a = 0; mask over range(1 << n)." },
  { p: "Math & geometry (matrices)", when: "Rotate/spiral/zero a matrix in place; big-number arithmetic; fast power; cycle detection on a number sequence", tpl: "Matrix: transpose then reverse rows (rotate), or shrink four boundaries (spiral). Use the first row/column as markers for O(1) space. pow: square the base, halve n. Digits: simulate grade-school arithmetic from the right with a carry." },
];
