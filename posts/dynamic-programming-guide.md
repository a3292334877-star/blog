---
title: 动态规划（DP）从入门到竞赛实战：状态设计、背包模型与区间树形拆解
date: 2026-12-05
description: 系统拆解动态规划的建模五步法与四大高频模型：线性 DP、0-1/完全/多重背包、区间 DP 与树形 DP，讲透空间滚动的遍历方向原理、C++17 竞赛模板与常见 WA 陷阱。
tags: [C++, 算法, 动态规划, 教程]
cover: /covers/dynamic-programming-guide.svg
---

<div class="math-hero-meta">
  <span class="math-badge">🏆 蓝桥杯 / 面试核心</span>
  <span class="math-badge">🧭 四大 DP 模型决策图</span>
  <span class="math-badge">🎒 背包遍历方向本质</span>
  <span class="math-badge">🌲 区间 DP 与树形 DP</span>
  <span class="math-badge">💻 C++17 标准模板</span>
</div>

很多同学初学动态规划（Dynamic Programming, DP）时都会有同一种挫败感：**看题解只有十行 `for` 循环，合上题解自己面对新题却连 `dp` 数组开几维都不知道**。

之所以觉得 DP 像“玄学”，往往是因为跳过了**从暴力搜索到状态压缩**的中间桥梁，直接去背状态转移方程。动态规划从来不是凭空猜公式，它的本质只有一句话：**把指数级的穷举搜索，按“只保留对未来决策有用的最小历史摘要（状态）”合并不必要的重复计算**。

本文沿着蓝桥杯、LeetCode 与考研机试最常考的四类模型——**线性 DP、背包 DP、区间 DP、树形 DP**，把状态定义、遍历顺序与降维技巧拆成一套可复用的标准动作。

<!-- more -->

---

## 🧭 动态规划模型识别导图

拿到一道求“最大/最小代价”或“方案总数”的题目，而且贪心法能举出反例时，先按输入数据的拓扑结构对号入座：

<DpDecisionTree />

---

## 一、告别“凭感觉猜方程”：DP 建模五步法

任何一道 DP 题，动笔写代码前都应该在草稿纸上按顺序回答这五个问题。只要第 1 步的状态含义足够精确，第 2 步的转移方程几乎是自动写出来的：

<StepCards>
  <StepCard num="1" title="定义状态的精确物理含义">
    明确 <code>dp[i]</code> 或 <code>dp[i][j]</code> 代表什么（注意区分<strong>“前 i 个元素中的最优解”</strong>还是<strong>“必须以第 i 个元素结尾的最优解”</strong>，一字之差决定了转移能不能接上）。
  </StepCard>
  <StepCard num="2" title="按「最后一步决策」分类写转移方程">
    不要试图同时脑补整个过程。盯住最后一个被处理的对象：选还是不选？最后一次从哪里跳过来？最后一次合并的分界点在哪？把互斥且完备的几类情况取 <code>max / min / sum</code>。
  </StepCard>
  <StepCard num="3" title="确定边界与非法状态的初值">
    空集 <code>dp[0]</code> 是多少？求最大值时，不可达状态必须初始化为 <code>-INF</code>（如 <code>-1e18</code>）而非 <code>0</code>，否则“非法状态 + 正收益”会污染正确答案。
  </StepCard>
  <StepCard num="4" title="敲定循环计算顺序（拓扑序）">
    在计算新状态时，等号右边引用的所有子状态<strong>必须已经算完</strong>。这正是区间 DP 必须先枚举长度、0-1 背包一维优化必须倒序的根本原因。
  </StepCard>
  <StepCard num="5" title="检查能否滚动数组降维与防溢出">
    若第 <code>i</code> 层只依赖第 <code>i - 1</code> 层，可压缩掉第一维；计数类题目每一步加法都要及时取模，权值累加超出 $2 \times 10^9$ 务必改用 <code>long long</code>。
  </StepCard>
</StepCards>

### 什么时候能用 DP？（三大前提）

1. **重叠子问题**：暴力 DFS 会反复计算相同的参数组合（若先写记忆化搜索 `dfs(i, rem)`，把参数直接变成数组下标就是递推 DP）。
2. **最优子结构**：全局最优解包含局部子问题的最优解。
3. **无后效性**：一旦某个状态确定，“当初是怎么走到这个状态的”对后续决策没有任何影响。如果未来决策依赖历史细节，说明**状态维度不够**，需要把缺失的约束补进状态下标里。

---

## 二、线性 DP：前缀与双序列的艺术

线性 DP 的状态沿着序列下标单向推进。最值得对比的是下面两个经典定义：

### 1. 最大子段和 vs 最长递增子序列（LIS）

为什么这两题都必须定义成**“以第 `i` 个元素结尾”**，而不能定义成“前 `i` 个元素的最优值”？
因为子段要求**连续**、递增子序列要求**新元素大于前一个结尾元素**。如果只知道“前 `i-1` 个元素里的最优长度”，却不知道那个最优序列结尾是谁、在哪儿断开，第 `i` 个元素根本无法判断能不能接上去！

<MathShowcase title="📐 必须以 a[i] 结尾的两大线性转移">

最大子段和与最长递增子序列（LIS）的状态递推式：

$$
dp_{\mathrm{sub}}[i] = \max\bigl(a[i],\; dp_{\mathrm{sub}}[i-1] + a[i]\bigr)
$$

$$
dp_{\mathrm{lis}}[i] = 1 + \max_{0 \le j < i,\; a[j] < a[i]} dp_{\mathrm{lis}}[j]
$$

</MathShowcase>

当 $n \le 2000$ 时，$O(n^2)$ 的 LIS 完全够用；当 $n = 10^5$ 时，则需要维护“长度为 $k$ 的递增子序列的最小结尾值”单调数组，用二分查找优化到 $O(n \log n)$：

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

// O(n log n) 求严格最长递增子序列长度
int lengthOfLIS(const vector<int>& a) {
    vector<int> tails; // tails[k] 存长度为 k+1 的上升子序列的最小结尾元素
    for (int x : a) {
        // 若求「非严格递增（允许相等）」，把 lower_bound 换成 upper_bound
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) {
            tails.push_back(x);
        } else {
            *it = x; // 贪心压低同长度的结尾值，给后续元素留出更大空间
        }
    }
    return static_cast<int>(tails.size());
}
```

### 2. 双序列线性 DP：最长公共子序列（LCS）与编辑距离

面对两个字符串 $A[1..n]$ 和 $B[1..m]$，标准状态就是二维前缀：`dp[i][j]` 表示 $A$ 的前 $i$ 个字符与 $B$ 的前 $j$ 个字符的匹配结果。盯住末尾一对字符 $(A_i, B_j)$ 只有两种情况：

<MathShowcase title="📐 最长公共子序列（LCS）状态转移">

$$
dp[i][j] =
\begin{cases}
dp[i-1][j-1] + 1, & A_i = B_j \\
\max\bigl(dp[i-1][j],\; dp[i][j-1]\bigr), & A_i \neq B_j
\end{cases}
$$

</MathShowcase>

---

## 三、背包 DP：彻底讲透“正序”与“逆序”

给定容量为 $W$ 的背包与 $n$ 件物品（体积 $w_i$，价值 $v_i$），核心矛盾只有一个：**每件物品到底能拿几次？**

| 背包类型 | 每件物品可用次数 | 二维原始转移依赖 | 一维空间压缩时容量 $j$ 的遍历方向 |
| :--- | :---: | :--- | :--- |
| **0-1 背包** | 最多 $1$ 次 | 上一行的 `dp[i-1][j - w]` | **逆序**：`j` 从 `W` 递减到 `w[i]` |
| **完全背包** | 无限次 | **当前行**已更新的 `dp[i][j - w]` | **正序**：`j` 从 `w[i]` 递增到 `W` |
| **多重背包** | 最多 $c_i$ 次 | 拆成 $\lceil \log_2 c_i \rceil$ 件 0-1 物品 | 拆分后按 **0-1 背包逆序** |
| **分组背包** | 每组至多选 $1$ 件 | 上一组的 `dp[g-1][j - w]` | 外层枚举组，中层**逆序**枚举容量，内层枚举组内物品 |

::: tip 💡 为什么 0-1 背包一维数组必须逆序，而完全背包必须正序？
把二维表画出来就一目了然：
- **0-1 背包**的原始方程是 $dp[i][j] = \max(dp[i-1][j],\; dp[i-1][j - w_i] + v_i)$。去掉第一维后，计算 `dp[j]` 时需要读取的是**还没被第 $i$ 件物品更新过的旧值 `dp[j - w_i]`**。如果正序遍历，较小的 `dp[j - w_i]` 已经先装入过一次物品 $i$，算到 `dp[j]` 时就会把物品 $i$ 再装第二次！**逆序从大到小更新**，保证左边较小的下标始终停留在上一轮（$i-1$）的旧状态。
- **完全背包**恰恰相反：每件物品允许重复选，我们**本来就希望**在可能已经选过若干件物品 $i$ 的基础上再多选一件，对应二维方程里的同层依赖 $dp[i][j - w_i] + v_i$，因此**正序从小到大遍历**刚好一步到位！
:::

### C++17 三大背包精简竞赛模板

```cpp
#include <algorithm>
#include <vector>
using namespace std;

// 1. 0-1 背包：每件最多选 1 次（容量逆序）
long long zeroOneKnapsack(int W, const vector<int>& w, const vector<long long>& v) {
    vector<long long> dp(W + 1, 0);
    for (size_t i = 0; i < w.size(); ++i) {
        for (int j = W; j >= w[i]; --j) {
            dp[j] = max(dp[j], dp[j - w[i]] + v[i]);
        }
    }
    return dp[W];
}

// 2. 完全背包：每件可选无限次（容量正序）
long long completeKnapsack(int W, const vector<int>& w, const vector<long long>& v) {
    vector<long long> dp(W + 1, 0);
    for (size_t i = 0; i < w.size(); ++i) {
        for (int j = w[i]; j <= W; ++j) {
            dp[j] = max(dp[j], dp[j - w[i]] + v[i]);
        }
    }
    return dp[W];
}

// 3. 多重背包：二进制拆分优化 O(W * Σ log c_i)
// 原理：把数量 c 拆成 1, 2, 4, ..., 2^k, 余数 r，它们能组合出 [0, c] 内的任意整数件！
long long boundedKnapsack(int W, const vector<int>& w, const vector<long long>& v, const vector<int>& cnt) {
    vector<long long> dp(W + 1, 0);
    for (size_t i = 0; i < w.size(); ++i) {
        int rem = cnt[i];
        for (int k = 1; rem > 0; k <<= 1) {
            int take = min(k, rem);
            rem -= take;
            long long bw = 1LL * take * w[i];
            long long bv = take * v[i];
            if (bw > W) continue;
            for (int j = W; j >= bw; --j) {
                dp[j] = max(dp[j], dp[j - bw] + bv);
            }
        }
    }
    return dp[W];
}
```

::: danger 🚨 关键细节：「至多装 $W$」与「恰好装满 $W$」初始化完全不同！
- 若题目问**容量不超过 $W$ 的最大价值**：`dp[0..W]` 全部初始化为 `0`（任何容量都可以什么都不装，合法价值为 `0`）。
- 若题目问**必须恰好装满容量 $W$ 的最大价值**：只有 `dp[0] = 0`，其余 `dp[1..W]` **必须全部初始化为 `-INF`（例如 `-1e18`）**！因为容量 $>0$ 时什么都不装是非法状态，只有从 `dp[0]` 一步步合法转移过来的容量才有效。
:::

<QuizPanel>
<template #question>【自测 1 · 组合数 vs 排列数】用面值为 <code>coins = [1, 2, 5]</code> 的硬币凑出总金额 <code>amount</code>（硬币数量无限）。若求<strong>组合数</strong>（<code>1+2</code> 与 <code>2+1</code> 算同一种方案），外层循环和内层循环应该怎么排？<br>A. 外层正序枚举金额，内层枚举硬币<br>B. 外层枚举硬币，内层正序枚举金额<br>C. 外层枚举硬币，内层逆序枚举金额<br>D. 两种顺序结果一样</template>

**答案：B**

- **外层枚举硬币、内层正序枚举金额**（完全背包标准写法）：硬币被强制按 `1 → 2 → 5` 的固定次序依次考虑，因此只会统计出 `1 + 2`，绝不会回头再统计 `2 + 1`，得到的是**组合数**。
- 如果反过来**外层枚举金额、内层枚举硬币**：凑金额 `3` 时，既可以从 `dp[2] + 硬币1` 转移，也可以从 `dp[1] + 硬币2` 转移，两种顺序都会被算进去，得到的是**排列数**（类似爬楼梯问题）！
</QuizPanel>

---

## 四、区间 DP：从小区间拼成大区间

当你看到“每次合并相邻两堆石子”“戳气球”“回文子串分割/消去”且数据规模在 $n \le 500$ 左右时，基本可以锁定**区间 DP**。

### 核心套路：先枚举区间长度 `len`

设 `dp[l][r]` 表示把区间 $[l, r]$ 合并成一堆的最小代价。盯住**最后一次合并**：在最后一步之前，$[l, r]$ 一定是先分成了左右两堆 $[l, k]$ 和 $[k+1, r]$，各自合并完后再合二为一（代价为区间总重量 $\text{sum}(l, r)$）：

<MathShowcase title="📐 石子合并（区间 DP 标准方程）">

$$
dp[l][r] = \min_{l \le k < r}\Bigl\{\, dp[l][k] + dp[k+1][r] \,\Bigr\} + \text{sum}(l, r)
\qquad (dp[i][i] = 0)
$$

</MathShowcase>

为什么绝对不能写 `for (int l = 1; l <= n; ++l) for (int r = l + 1; r <= n; ++r)`？
因为算 `dp[1][n]` 时需要用到**左端点更大的子区间 `dp[k+1][n]`**（此时 $k+1 > 1$，如果外层按 `l` 从小到大算，`dp[k+1][n]` 根本还没算出来！）。**最稳妥的固定模板永远是第一层循环枚举区间长度 `len` 从 `2` 到 `n`**：

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

// 区间 DP 标准模板：石子合并最小代价 O(n^3)
long long mergeStones(const vector<int>& a) {
    int n = static_cast<int>(a.size());
    vector<long long> pref(n + 1, 0);
    for (int i = 0; i < n; ++i) pref[i + 1] = pref[i] + a[i];

    const long long INF = (1LL << 60);
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 1, INF));
    for (int i = 1; i <= n; ++i) dp[i][i] = 0; // 长度为 1 无需合并，代价为 0

    for (int len = 2; len <= n; ++len) {              // ① 先枚举区间长度
        for (int l = 1; l + len - 1 <= n; ++l) {      // ② 再枚举左端点
            int r = l + len - 1;                      // ③ 算出右端点
            long long rangeSum = pref[r] - pref[l - 1];
            for (int k = l; k < r; ++k) {             // ④ 枚举最后一次合并的分界点
                dp[l][r] = min(dp[l][r], dp[l][k] + dp[k + 1][r] + rangeSum);
            }
        }
    }
    return dp[1][n];
}
```

> 💡 **环形区间小技巧**：如果石子围成一圈（环形区间 DP），不要在下标取模里绕晕——直接**把原数组复制一份接在后面变成长度 $2n$ 的链**（`b[i] = b[i + n] = a[i]`），跑完链上区间 DP 后，对所有长度为 $n$ 的窗口 $\min_{1 \le i \le n} dp[i][i + n - 1]$ 取最优解即可！

---

## 五、树形 DP：DFS 后序回溯汇总子树

树天然没有环，父节点的状态完全由它的若干棵子树决定。因此树形 DP 的拓扑序就是**一次 DFS 后序遍历**：先递归把所有儿子 `v` 的 `dp[v]` 算完，回溯时再汇总到父节点 `u`。

### 经典母题：没有上司的舞会（树的最大权独立集）

树上有 $n$ 名职员，每人有快乐值 $w_u$；若直接上司出席，则直接下属不能出席。求最大总快乐值。

- 状态定义：
  - `dp[u][0]`：以 $u$ 为根的子树中，**不选 $u$** 时的最大快乐值；
  - `dp[u][1]`：以 $u$ 为根的子树中，**选 $u$** 时的最大快乐值。
- 转移逻辑：
  - 若**不选 $u$**，每个儿子 $v$ 选或不选都合法，各自取 $\max(dp[v][0], dp[v][1])$ 累加；
  - 若**选 $u$**，所有儿子 $v$ 都不能选，只能累加 $dp[v][0]$。

```cpp
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

// 树形 DP 模板：树的最大权独立集 O(n)
long long maxPartyHappiness(int root, const vector<vector<int>>& adj, const vector<long long>& w) {
    int n = static_cast<int>(w.size());
    vector<array<long long, 2>> dp(n, {0, 0});

    auto dfs = [&](auto& self, int u, int parent) -> void {
        dp[u][0] = 0;
        dp[u][1] = w[u];
        for (int v : adj[u]) {
            if (v == parent) continue;
            self(self, v, u); // 先把子树算完
            dp[u][0] += max(dp[v][0], dp[v][1]);
            dp[u][1] += dp[v][0];
        }
    };

    dfs(dfs, root, -1);
    return max(dp[root][0], dp[root][1]);
}
```

---

## 六、考场高频 WA / TLE 避坑清单

1. **乱用 `memset(dp, 0x3f, sizeof dp)` 给 `long long` 或 `vector` 赋值**：在现代 C++ 中优先使用 `vector<long long> dp(n, INF)`（其中 `INF = 1e18`），不仅类型安全，还能避免两个 `LLONG_MAX` 相加直接有符号溢出变成负数！
2. **滚动数组忘记清空下一轮缓冲**：如果手写 `dp[cur][j]` 和 `dp[prev][j]` 交替滚动，每轮进入 `cur` 前**必须先把 `dp[cur]` 重置为初值（`0` 或 `-INF`）**，否则上一轮残留在 `dp[cur]` 里的旧答案会幽灵般混入本轮。
3. **树上背包复杂度假死**：在树形 DP 中做树上背包合并子树时，内层枚举当前已合并子树大小 `sz[u]` 上限必须卡紧到实际点数，才能借助“任意两点只在 LCA 处贡献一次复杂度”把看似 $O(n^3)$ 的三层循环严格降为 $O(n^2)$。

---

## 七、实战自测巩固

<QuizPanel>
<template #question>【自测 2 · 区间 DP 顺序】在求解最长回文子序列时，转移方程为：当 <code>s[l] == s[r]</code> 时 <code>dp[l][r] = dp[l + 1][r - 1] + 2</code>，否则 <code>dp[l][r] = max(dp[l + 1][r], dp[l][r - 1])</code>。如果不按区间长度枚举，改用双层下标循环，正确的遍历方向是？<br>A. <code>l</code> 从 <code>0</code> 到 <code>n-1</code>，<code>r</code> 从 <code>l+1</code> 到 <code>n-1</code><br>B. <code>l</code> 从 <code>n-1</code> 递减到 <code>0</code>，<code>r</code> 从 <code>l+1</code> 递增到 <code>n-1</code><br>C. <code>l</code> 从 <code>0</code> 到 <code>n-1</code>，<code>r</code> 从 <code>n-1</code> 递减到 <code>l+1</code><br>D. 以上顺序均可</template>

**答案：B**

观察依赖关系：计算 `dp[l][r]` 需要用到**下一行的 `dp[l + 1][...]`** 以及**同一行左边的 `dp[l][r - 1]`**。因此行号 `l` 必须**从下往上（`n-1 → 0` 递减）**算，保证 `l + 1` 行已经就绪；列号 `r` 必须**从左往右（`l + 1 → n-1` 递增）**算，保证 `r - 1` 列已经就绪。这也是为什么考场上不确定方向时，直接写“外层枚举长度 `len`”最不容易出错。
</QuizPanel>

<QuizPanel>
<template #question>【自测 3 · 状态无后效性】在「打家劫舍 / 买卖股票含冷冻期」问题中，卖出股票后第二天处于冷冻期不能买入。仅定义一维状态 <code>dp[i]</code> 为前 <code>i</code> 天的最大利润为什么写不出正确转移？应该怎么改？<br>A. 因为股票问题只能用贪心，不能用 DP<br>B. 因为“前 i 天最大利润”丢失了第 i 天结束时手里是否持股、是否刚卖出进入冷冻期的信息（有后效性）；应扩充为 <code>dp[i][0/1/2]</code> 区分三种当天结束状态<br>C. 只需要把数组倒着遍历即可<br>D. 必须开三维数组枚举所有买卖配对</template>

**答案：B**

第 `i + 1` 天能不能买入、能不能卖出，取决于第 `i` 天结束时处于**持股**、**未持股且处于冷冻期**还是**未持股且非冷冻期**。只存一个最大利润数字丢失了这一约束，破坏了无后效性。把这 3 种状态显式作为第二维 `dp[i][0..2]`，转移立刻恢复为 $O(n)$ 线性递推！
</QuizPanel>
