<template>
  <div class="shuoshuo-page-container">
    <!-- 顶部概览与统计 -->
    <div class="timeline-header-card">
      <div class="author-badge-row">
        <div class="avatar-ring" aria-hidden="true">
          <span class="avatar-icon">🌸</span>
        </div>
        <div class="author-info">
          <div class="author-name">Sakiko</div>
          <div class="author-bio">日常记录 · 灵感碎片 · 学习心路</div>
        </div>
        <div class="stats-pills">
          <span class="stat-pill"><strong>{{ shuoshuoList.length }}</strong> 条碎碎念</span>
          <span class="stat-pill"><strong>{{ years.length }}</strong> 个年份</span>
        </div>
      </div>

      <div class="filter-bar">
        <div class="year-filters">
          <button
            type="button"
            class="filter-chip"
            :class="{ active: selectedYear === 'all' }"
            :aria-pressed="selectedYear === 'all'"
            @click="selectedYear = 'all'"
          >
            全部
          </button>
          <button
            v-for="y in years"
            :key="y"
            type="button"
            class="filter-chip"
            :class="{ active: selectedYear === y }"
            :aria-pressed="selectedYear === y"
            @click="selectedYear = y"
          >
            {{ y }} 年
          </button>
        </div>

        <div class="search-mini">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="搜索碎碎念内容或标签..."
            aria-label="搜索碎碎念内容或标签"
            class="search-mini-input"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="search-mini-clear"
            aria-label="清空搜索"
            @click="searchQuery = ''"
          >✕</button>
        </div>
      </div>
    </div>

    <!-- 时光轴主体 -->
    <div class="timeline-stream">
      <!-- 筛选/搜索结果数播报，供屏幕阅读器感知结果变化 -->
      <p class="sr-only" role="status" aria-live="polite">{{ resultCountText }}</p>
      <div v-for="group in groupedShuoshuo" :key="group.year" class="year-group">
        <div class="year-marker">
          <span class="year-flag">{{ group.year }}</span>
          <div class="year-line"></div>
        </div>

        <div class="timeline-nodes">
          <article
            v-for="(item, index) in group.items"
            :key="item.id"
            class="timeline-card"
            :style="{ animationDelay: Math.min(index, 8) * 45 + 'ms' }"
          >
            <!-- 左侧时间与点 -->
            <div class="node-axis">
              <div class="node-dot" :class="'mood-' + item.tagType"></div>
              <div class="node-line"></div>
            </div>

            <!-- 卡片内容 -->
            <div class="card-body">
              <div class="card-meta">
                <time class="date-text" :datetime="item.date">{{ item.displayDate }}</time>
                <span class="tag-badge" :class="'badge-' + item.tagType">{{ item.tag }}</span>
              </div>

              <div class="card-content-text">
                {{ item.content }}
              </div>
            </div>
          </article>
        </div>
      </div>

      <div v-if="groupedShuoshuo.length === 0" class="empty-state">
        <span class="empty-emoji" aria-hidden="true">🍃</span>
        <p>没有找到相关碎碎念哦~</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
// @ts-expect-error VitePress 在构建时注入 data 导出，.mjs 源文件里没有这个具名导出。
import { data as shuoshuoList } from '../../shuoshuo.data.mjs'

interface ShuoshuoItem {
  date: string // YYYY-MM-DD
  year: string
  displayDate: string
  content: string
  tag: string
  tagType: 'daily' | 'study' | 'milestone' | 'mood'
}

// 数据源已按日期倒序，年份出现即有序，直接去重即可（避免重复排序）。
// 同一天可能有多条，为每条生成稳定 id 供 v-for key 使用（按全局顺序编号）。
const itemsWithId: (ShuoshuoItem & { id: string })[] = shuoshuoList.map((item: ShuoshuoItem, i: number) => ({
  ...item,
  id: item.date + '-' + i,
}))

const years = Array.from(new Set<string>(itemsWithId.map((item) => item.year)))

const selectedYear = ref('all')
const searchQuery = ref('')

const filteredList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const year = selectedYear.value
  return itemsWithId.filter((item) => {
    if (year !== 'all' && item.year !== year) return false
    if (q) {
      const matchContent = item.content.toLowerCase().includes(q)
      const matchTag = item.tag.toLowerCase().includes(q)
      const matchDate = item.date.includes(q)
      if (!matchContent && !matchTag && !matchDate) return false
    }
    return true
  })
})

// 用 Map 分组替代数组 find，避免 O(n²)；列表倒序保证年份分组天然降序。
const groupedShuoshuo = computed(() => {
  const map = new Map<string, (ShuoshuoItem & { id: string })[]>()
  for (const item of filteredList.value) {
    let group = map.get(item.year)
    if (!group) {
      group = []
      map.set(item.year, group)
    }
    group.push(item)
  }
  return Array.from(map, ([year, items]) => ({ year, items }))
})

// 播报筛选/搜索后的结果数，空态与有结果时给出不同文案
const resultCountText = computed(() => {
  const total = filteredList.value.length
  if (total === 0) return '没有找到相关碎碎念'
  return `共 ${total} 条碎碎念`
})
</script>

<style scoped>
/* 仅屏幕阅读器可见的播报文本 */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.shuoshuo-page-container {
  margin: 24px 0 48px;
}

.timeline-header-card {
  padding: 22px 24px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 18px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
  margin-bottom: 32px;
}

.author-badge-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.avatar-ring {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--sakura-pink), var(--sakura-deep));
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 14px rgba(217, 122, 140, 0.35);
}

.avatar-icon {
  font-size: 24px;
}

.author-info {
  flex: 1;
  min-width: 140px;
}

.author-name {
  font-size: 17px;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.author-bio {
  font-size: 13px;
  color: var(--vp-c-text-3);
  margin-top: 2px;
}

.stats-pills {
  display: flex;
  gap: 10px;
}

.stat-pill {
  font-size: 12px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  padding: 4px 12px;
  border-radius: 20px;
  border: 1px solid var(--vp-c-divider);
}

.stat-pill strong {
  color: var(--accent-color);
  font-weight: 700;
}

.filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 14px;
  border-top: 1px dashed var(--vp-c-divider);
}

.year-filters {
  display: flex;
  gap: 8px;
}

.filter-chip {
  padding: 6px 14px;
  border-radius: 16px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-chip:hover {
  border-color: var(--sakura-pink);
  color: var(--accent-color);
}

.filter-chip.active {
  background: linear-gradient(135deg, var(--sakura-pink), var(--sakura-deep));
  color: #fff;
  border-color: transparent;
  box-shadow: 0 2px 8px rgba(217, 122, 140, 0.3);
}

.search-mini {
  position: relative;
  display: flex;
  align-items: center;
}

.search-mini-input {
  padding: 6px 30px 6px 14px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  font-size: 13px;
  color: var(--vp-c-text-1);
  outline: none;
  min-width: 220px;
  transition: border-color 0.2s;
}

.search-mini-clear {
  position: absolute;
  right: 8px;
  border: 0;
  background: transparent;
  color: var(--vp-c-text-3);
  font-size: 12px;
  padding: 4px;
  cursor: pointer;
}
.search-mini-clear:hover {
  color: var(--vp-c-text-1);
}

.search-mini-input:focus {
  border-color: var(--sakura-pink);
}

.timeline-stream {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.year-marker {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.year-flag {
  font-size: 18px;
  font-weight: 800;
  color: var(--sakura-deep);
  font-family: var(--vp-font-family-mono);
  padding: 4px 14px;
  background: color-mix(in srgb, var(--sakura-light) 60%, var(--vp-c-bg-elv));
  border: 1px solid var(--sakura-pink);
  border-radius: 20px;
  box-shadow: 0 2px 10px rgba(245, 184, 196, 0.25);
}

.year-line {
  flex: 1;
  height: 2px;
  background: linear-gradient(90deg, var(--sakura-pink), transparent);
}

.timeline-nodes {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.timeline-card {
  display: flex;
  gap: 20px;
  position: relative;
  animation: fade-in-up 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.node-axis {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 24px;
  flex-shrink: 0;
  padding-top: 14px;
}

.node-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 3px solid var(--vp-c-bg);
  box-shadow: 0 0 0 2px var(--sakura-pink);
  background: var(--sakura-deep);
  z-index: 2;
  transition: transform 0.3s, box-shadow 0.3s;
}

.timeline-card:hover .node-dot {
  transform: scale(1.3);
  box-shadow: 0 0 0 4px var(--sakura-pink);
}

.node-dot.mood-milestone {
  background: #f59e0b;
  box-shadow: 0 0 0 2px #f59e0b;
}

.node-dot.mood-study {
  background: #3b82f6;
  box-shadow: 0 0 0 2px #3b82f6;
}

.node-line {
  flex: 1;
  width: 2px;
  background: var(--vp-c-divider);
  margin-top: 6px;
}

.card-body {
  flex: 1;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 16px 20px;
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1),
              box-shadow 0.25s,
              border-color 0.25s;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.03);
}

.timeline-card:hover .card-body {
  transform: translateX(4px);
  border-color: var(--sakura-pink);
  box-shadow: 0 8px 24px rgba(245, 184, 196, 0.2);
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.date-text {
  font-size: 12px;
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono);
}

.tag-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 8px;
  font-weight: 600;
}

.badge-milestone {
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
}

.badge-study {
  background: rgba(59, 130, 246, 0.12);
  color: #2563eb;
}

.badge-daily {
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
}

.badge-mood {
  background: rgba(217, 122, 140, 0.14);
  color: var(--sakura-deep);
}

.card-content-text {
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--vp-c-text-1);
}

.empty-state {
  text-align: center;
  padding: 48px;
  color: var(--vp-c-text-3);
}

.empty-emoji {
  font-size: 32px;
  display: block;
  margin-bottom: 8px;
}

@media (max-width: 640px) {
  .search-mini-input {
    width: 100%;
  }
  .filter-bar {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
