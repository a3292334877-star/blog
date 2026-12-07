<script setup lang="ts">
import '../styles/math-diagram.css'
</script>

<template>
  <div class="math-diagram-container">
    <svg viewBox="0 0 760 320" role="img" aria-label="动态规划四类核心模型识别决策图" style="width: 100%; max-width: 720px; height: auto;">
      <defs>
        <linearGradient id="dp-tree-blue" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.92" />
          <stop offset="100%" stop-color="#7c3aed" stop-opacity="0.96" />
        </linearGradient>
        <linearGradient id="dp-tree-pink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e11d48" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#d97a8c" stop-opacity="0.96" />
        </linearGradient>
        <linearGradient id="dp-tree-amber" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d97706" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.96" />
        </linearGradient>
        <linearGradient id="dp-tree-green" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#059669" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#10b981" stop-opacity="0.96" />
        </linearGradient>
        <filter id="dp-tree-shadow" x="-8%" y="-8%" width="116%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" flood-opacity="0.14" />
        </filter>
      </defs>

      <!-- 根节点 -->
      <g filter="url(#dp-tree-shadow)">
        <rect x="218" y="12" width="324" height="54" rx="14" fill="url(#dp-tree-blue)" />
        <text x="380" y="45" fill="#ffffff" font-size="15.5" font-weight="bold" text-anchor="middle">最优化 / 方案计数（重叠子问题 + 无后效性）</text>
      </g>

      <!-- 分支连接线 -->
      <path d="M 380 66 L 380 94 M 105 94 L 660 94" fill="none" style="stroke: var(--dg-axis);" stroke-width="2" />
      <line x1="105" y1="94" x2="105" y2="124" style="stroke: var(--dg-pink);" stroke-width="2.4" />
      <line x1="290" y1="94" x2="290" y2="124" style="stroke: var(--dg-c4);" stroke-width="2.4" />
      <line x1="475" y1="94" x2="475" y2="124" style="stroke: var(--dg-amber);" stroke-width="2.4" />
      <line x1="660" y1="94" x2="660" y2="124" style="stroke: var(--dg-c3);" stroke-width="2.4" />

      <!-- ① 线性 DP -->
      <g filter="url(#dp-tree-shadow)">
        <rect x="25" y="124" width="160" height="122" rx="12" fill="url(#dp-tree-pink)" />
        <text x="105" y="150" fill="#ffffff" font-size="14" font-weight="bold" text-anchor="middle">① 线性 DP</text>
        <text x="105" y="175" fill="#ffe4e6" font-size="12.5" text-anchor="middle">前缀 i / 双序列 (i, j)</text>
        <text x="105" y="196" fill="#ffe4e6" font-size="12.5" text-anchor="middle">LIS · LCS · 编辑距离</text>
        <text x="105" y="221" fill="#ffffff" font-size="12" text-anchor="middle">按位置从左到右递推</text>
      </g>

      <!-- ② 背包 DP -->
      <g filter="url(#dp-tree-shadow)">
        <rect x="210" y="124" width="160" height="122" rx="12" fill="url(#dp-tree-blue)" />
        <text x="290" y="150" fill="#ffffff" font-size="14" font-weight="bold" text-anchor="middle">② 背包 DP</text>
        <text x="290" y="175" fill="#e0e7ff" font-size="12.5" text-anchor="middle">受限容量选物品</text>
        <text x="290" y="196" fill="#e0e7ff" font-size="12.5" text-anchor="middle">0-1逆序 / 完全正序</text>
        <text x="290" y="221" fill="#ffffff" font-size="12" text-anchor="middle">多重背包二进制拆分</text>
      </g>

      <!-- ③ 区间 DP -->
      <g filter="url(#dp-tree-shadow)">
        <rect x="395" y="124" width="160" height="122" rx="12" fill="url(#dp-tree-amber)" />
        <text x="475" y="150" fill="#ffffff" font-size="14" font-weight="bold" text-anchor="middle">③ 区间 DP</text>
        <text x="475" y="175" fill="#fef3c7" font-size="12.5" text-anchor="middle">大区间由小区间合并</text>
        <text x="475" y="196" fill="#fef3c7" font-size="12.5" text-anchor="middle">dp[l][r] 枚举分割点 k</text>
        <text x="475" y="221" fill="#ffffff" font-size="12" text-anchor="middle">外层必须先枚举长度 len</text>
      </g>

      <!-- ④ 树形 / 状压 DP -->
      <g filter="url(#dp-tree-shadow)">
        <rect x="580" y="124" width="160" height="122" rx="12" fill="url(#dp-tree-green)" />
        <text x="660" y="150" fill="#ffffff" font-size="14" font-weight="bold" text-anchor="middle">④ 树形 / 状压 DP</text>
        <text x="660" y="175" fill="#d1fae5" font-size="12.5" text-anchor="middle">树上父子 / 小集合 n≤20</text>
        <text x="660" y="196" fill="#d1fae5" font-size="12.5" text-anchor="middle">dp[u][0/1] · dp[mask]</text>
        <text x="660" y="221" fill="#ffffff" font-size="12" text-anchor="middle">DFS 回溯汇总子树信息</text>
      </g>

      <!-- 底部口诀 -->
      <text x="380" y="284" style="fill: var(--dg-label);" font-size="13" text-anchor="middle">先看拓扑结构定状态维度，再抓「最后一步决策」写转移方程，最后核对计算顺序与初值。</text>
    </svg>
    <div class="math-diagram-caption">💡 图 1：动态规划四大核心模型识别与遍历顺序速查</div>
  </div>
</template>
