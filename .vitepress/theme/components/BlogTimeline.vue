<template>
  <section class="timeline-section">
    <h2 class="section-heading">
      <span class="icon" aria-hidden="true">📅</span> {{ title }}
      <a v-if="showMore" class="section-more" :href="resolveSitePath('/posts/')">全部文章 →</a>
    </h2>

    <div class="timeline">
      <div v-for="group in grouped" :key="group.year" class="year-group">
        <div class="year-mark">
          <span class="dot"></span>
          <span class="text">{{ group.year }}</span>
        </div>

        <div v-for="(p, i) in group.items" :key="p.href" class="item"
          :style="{ animationDelay: Math.min(i, 8) * 40 + 'ms' }">
          <div class="marker">
            <span class="mdot"></span>
            <span class="mline"></span>
          </div>
          <a :href="resolveSitePath(p.href)" class="card">
            <time class="date" :datetime="isoDate(p.create)">{{ fmtShort(p.create) }}</time>
            <span class="title">{{ p.title }}</span>
            <span class="tags" v-if="p.tags?.length">
              <span v-for="t in p.tags.slice(0, 3)" :key="t" class="tag">{{ t }}</span>
              <span v-if="p.tags.length > 3" class="tag tag--more">+{{ p.tags.length - 3 }}</span>
            </span>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { resolveSitePath } from '../utils'
// @ts-expect-error VitePress 在构建时注入 data 导出，.mjs 源文件里没有这个具名导出。
import { data as posts } from '../../posts.data.mjs'

const props = withDefaults(defineProps<{
  limit?: number
  title?: string
  showMore?: boolean
}>(), {
  limit: 6,
  title: '文章时间线',
  showMore: true,
})

// 按年份分组返回有序数组；归档页（limit=0）渲染全量文章，分组一次缓存，避免每次渲染重复计算。
const grouped = computed(() => {
  const map = new Map<string, typeof posts>()
  const selectedPosts = props.limit > 0 ? posts.slice(0, props.limit) : posts
  for (const p of selectedPosts) {
    const y = new Date(p.create).getFullYear().toString()
    let group = map.get(y)
    if (!group) {
      group = []
      map.set(y, group)
    }
    group.push(p)
  }
  // 数据源按创建时间倒序，Map 保持插入顺序，年份分组天然降序
  return Array.from(map, ([year, items]) => ({ year, items }))
})

// 每篇文章的 ISO 日期只需计算一次并缓存（归档页全量文章避免每帧重复 toISOString）
const isoDateCache = new Map<number, string>()
function isoDate(ts: number) {
  let iso = isoDateCache.get(ts)
  if (!iso) {
    iso = new Date(ts).toISOString()
    isoDateCache.set(ts, iso)
  }
  return iso
}

function fmtShort(ts: number) {
  return new Date(ts).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
}
</script>

<style scoped>
.timeline-section {
  width: 100%;
  margin: 0 auto;
  padding: 24px 0 48px;
}
.section-heading {
  display: flex; align-items: center; gap: 8px;
  font-size: 22px;
  margin-bottom: 36px;
}
.section-more { margin-left: auto; font-size: 13px; font-weight: 600; color: var(--accent-color); }

.timeline { padding-left: 28px; position: relative; }

.year-group { margin-bottom: 32px; }

.year-mark {
  display: flex; align-items: center; gap: 12px;
  margin-left: -28px; margin-bottom: 18px;
  position: sticky; top: 64px; z-index: 2;
  padding: 6px 0;
  background: var(--vp-c-bg);
}
.dot {
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--accent-color);
  box-shadow: 0 0 0 4px rgba(217, 122, 140, 0.22);
  flex-shrink: 0;
}
.text { font-size: 20px; font-weight: 700; color: var(--accent-color); }

.item {
  display: flex; position: relative; margin-bottom: 18px;
  opacity: 0;
  transform: translateX(-12px);
  animation: item-in 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
@keyframes item-in {
  to { opacity: 1; transform: translateX(0); }
}

.marker {
  position: absolute; left: -22px; top: 0; bottom: -18px;
  width: 16px; display: flex; flex-direction: column; align-items: center;
}
.mdot {
  width: 10px; height: 10px; border-radius: 50%;
  background: var(--vp-c-divider); margin-top: 10px; flex-shrink: 0;
  transition: all 0.3s;
}
.mline {
  width: 2px; flex: 1; background: var(--vp-c-divider); margin-top: 4px;
}
.item:last-child .mline { display: none; }
.item:hover .mdot {
  background: var(--accent-color);
  box-shadow: 0 0 0 4px rgba(217, 122, 140, 0.18);
  transform: scale(1.3);
}

.card {
  width: 100%;
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  align-items: start;
  gap: 7px 12px;
  padding: 15px 18px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  color: var(--vp-c-text-1);
  box-shadow: var(--site-shadow-sm);
  transition: transform 0.3s, border-color 0.3s, box-shadow 0.3s;
  overflow: hidden;
}
.card:hover {
  transform: translateX(6px);
  border-color: var(--sakura-pink);
}
.date {
  grid-row: 1 / span 2;
  padding-top: 1px;
  color: var(--vp-c-text-3);
  font-size: 12px;
  white-space: nowrap;
}
.title {
  min-width: 0;
  color: var(--vp-c-text-1);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.tags {
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  overflow: hidden;
}
.tag {
  font-size: 11px; padding: 2px 8px;
  background: var(--sakura-light); border-radius: 10px;
  color: var(--vp-c-text-2); white-space: nowrap;
}
.tag--more { color: var(--accent-color); }

@media (max-width: 600px) {
  .timeline { padding-left: 20px; }
  .year-mark { margin-left: -20px; }
  .marker { left: -18px; }
  .card { grid-template-columns: 1fr; }
  .date, .title, .tags { grid-column: 1; }
  .date { grid-row: auto; }
}
</style>
