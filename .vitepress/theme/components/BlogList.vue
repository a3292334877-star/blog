<template>
  <section class="blog-list-section">
    <h2 class="section-heading">
      <span class="icon">📖</span> {{ title }}
      <a v-if="showMore" class="section-more" :href="resolveSitePath('/posts/')">查看全部 →</a>
    </h2>

    <div class="post-filters" v-if="posts.length > 1">
      <label>类型
        <select v-model="selectedType"><option v-for="item in types" :key="item">{{ item }}</option></select>
      </label>
      <label>标签
        <select v-model="selectedTag"><option v-for="item in tags" :key="item">{{ item }}</option></select>
      </label>
      <label>年份
        <select v-model="selectedYear"><option v-for="item in years" :key="item">{{ item }}</option></select>
      </label>
      <button v-if="hasActiveFilters" type="button" class="filter-reset" @click="resetFilters">重置</button>
    </div>

    <div class="post-grid">
      <article
        v-for="(p, i) in visiblePosts"
        :key="p.href"
        class="post-card"
        :style="{ animationDelay: Math.min(i, 5) * 60 + 'ms' }"
      >
        <a :href="resolveSitePath(p.href)" class="card-cover" v-if="p.cover" tabindex="-1" :aria-hidden="true">
          <img :src="resolveSitePath(p.cover)" :alt="p.title" loading="lazy" decoding="async" />
        </a>
        <div class="card-cover card-cover--placeholder" v-else aria-hidden="true">
          <span class="placeholder-icon">🌸</span>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <time class="card-date" :datetime="new Date(p.create).toISOString()">{{ fmtDate(p.create) }}</time>
            <span class="reading-time">阅读 {{ p.readingTime }} 分钟</span>
            <span class="post-type">{{ p.type }}</span>
          </div>
          <a :href="resolveSitePath(p.href)" class="card-title">{{ p.title }}</a>
          <p class="card-excerpt">{{ p.summary }}</p>
          <div class="card-tags" v-if="p.tags?.length">
            <a
              v-for="t in p.tags.slice(0, 3)"
              :key="t"
              :href="tagHref(t)"
              class="card-tag"
            ><span aria-hidden="true">🏷️</span> {{ t }}</a>
            <span v-if="p.tags.length > 3" class="card-tag card-tag--more">
              +{{ p.tags.length - 3 }}
            </span>
          </div>
        </div>
      </article>
    </div>

    <div v-if="!visiblePosts.length" class="empty">
      <p>{{ hasActiveFilters ? '没有符合条件的文章~' : '还没有文章~' }}</p>
      <button v-if="hasActiveFilters" type="button" class="empty-reset" @click="resetFilters">重置筛选</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { resolveSitePath } from '../utils'
// @ts-expect-error VitePress 在构建时注入 data 导出，.mjs 源文件里没有这个具名导出。
import { data as posts } from '../../posts.data.mjs'

const props = withDefaults(defineProps<{
  limit?: number
  title?: string
  showMore?: boolean
}>(), {
  limit: 0,
  title: '最新文章',
  showMore: true,
})

const selectedType = ref('全部')
const selectedTag = ref('全部')
const selectedYear = ref('全部')
const types = computed<string[]>(() => ['全部', ...new Set<string>(posts.map((p) => String(p.type)))])
const tags = computed<string[]>(() => ['全部', ...new Set<string>(posts.flatMap((p) => (p.tags || []).map(String)))])
const years = computed<string[]>(() => ['全部', ...new Set<string>(posts.map((p) => String(new Date(p.create).getFullYear())))])
const hasActiveFilters = computed(() =>
  selectedType.value !== '全部' || selectedTag.value !== '全部' || selectedYear.value !== '全部',
)

function resetFilters() {
  selectedType.value = '全部'
  selectedTag.value = '全部'
  selectedYear.value = '全部'
}

const filteredPosts = computed(() => posts.filter((p) =>
  (selectedType.value === '全部' || p.type === selectedType.value)
  && (selectedTag.value === '全部' || (p.tags ?? []).includes(selectedTag.value))
  && (selectedYear.value === '全部' || String(new Date(p.create).getFullYear()) === selectedYear.value),
))
const visiblePosts = computed(() => props.limit > 0 && !hasActiveFilters.value
  ? filteredPosts.value.slice(0, props.limit) : filteredPosts.value)

function syncFilters() {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  for (const [key, value] of [['type', selectedType.value], ['tag', selectedTag.value], ['year', selectedYear.value]]) {
    if (value === '全部') url.searchParams.delete(key)
    else url.searchParams.set(key, value)
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
}

onMounted(() => {
  const query = new URLSearchParams(window.location.search)
  if (types.value.includes(query.get('type') || '')) selectedType.value = query.get('type')!
  if (tags.value.includes(query.get('tag') || '')) selectedTag.value = query.get('tag')!
  if (years.value.includes(query.get('year') || '')) selectedYear.value = query.get('year')!
})
watch([selectedType, selectedTag, selectedYear], syncFilters)

function tagHref(tag: string) {
  return resolveSitePath(`tags/?q=${encodeURIComponent(tag)}`)
}

function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString('zh-CN', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}

</script>

<style scoped>
.blog-list-section {
  width: 100%;
  margin: 0 auto;
  padding: 32px 0;
}

.section-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 24px;
  margin-bottom: 28px;
  letter-spacing: -0.02em;
}
.section-more { margin-left: auto; font-size: 13px; font-weight: 600; color: var(--accent-color); }
.card-meta { display: flex; align-items: center; gap: 10px; }
.reading-time { font-size: 12px; color: var(--vp-c-text-3); }
.post-type { font-size: 12px; color: var(--accent-color); padding: 2px 8px; border-radius: 999px; background: var(--sakura-light); }
.post-filters { display: flex; gap: 12px; margin: -10px 0 22px; flex-wrap: wrap; }
.post-filters label { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--vp-c-text-2); }
.post-filters select { border: 1px solid var(--vp-c-divider); border-radius: 10px; background: var(--vp-c-bg); color: var(--vp-c-text-1); padding: 6px 10px; }
.filter-reset,
.empty-reset {
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--sakura-light);
  color: var(--accent-color);
  font-size: 13px;
  font-weight: 600;
  padding: 6px 14px;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}
.filter-reset:hover,
.empty-reset:hover {
  border-color: var(--accent-color);
}
.empty-reset {
  margin-top: 12px;
}

/* 2 列卡片网格，窄屏自动单列 */
.post-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
}
@media (max-width: 720px) {
  .post-grid { grid-template-columns: 1fr; }
}

.post-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  overflow: hidden;
  box-shadow: var(--site-shadow-sm);
  transition: transform 0.3s, box-shadow 0.3s, border-color 0.3s;
  /* 入场 stagger 动画 */
  opacity: 0;
  transform: translateY(24px);
  animation: card-in 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
@keyframes card-in {
  to { opacity: 1; transform: translateY(0); }
}

.post-card:hover {
  transform: translateY(-6px);
  box-shadow: var(--site-shadow-lg);
  border-color: var(--sakura-pink);
}

/* 封面图 */
.card-cover {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--sakura-light);
}
.card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.5s ease;
}
.post-card:hover .card-cover img {
  transform: scale(1.05);
}

/* 无封面占位 */
.card-cover--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--sakura-pink), var(--sakura-warm));
}
.placeholder-icon {
  font-size: 44px;
  opacity: 0.85;
  filter: drop-shadow(0 2px 6px rgba(0,0,0,0.1));
}

.card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 22px 24px 24px;
}

.card-date {
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.card-title {
  font-size: 19px;
  font-weight: 700;
  line-height: 1.4;
  margin: 8px 0 10px;
  color: var(--vp-c-text-1);
  transition: color 0.2s;
  /* 两行省略，保持卡片高度一致 */
  display: -webkit-box;
  min-height: 2.8em;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-title:hover { color: var(--accent-color); }

.card-excerpt {
  min-height: 4.8em;
  margin: 0;
  font-size: 14px;
  color: var(--vp-c-text-2);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-tags {
  display: flex;
  gap: 8px;
  margin-top: auto;
  padding-top: 14px;
  flex-wrap: wrap;
}

.card-tag {
  font-size: 12px;
  padding: 2px 10px;
  background: var(--sakura-light);
  border-radius: 12px;
  color: var(--vp-c-text-2);
  transition: all 0.2s;
}
.card-tag:hover {
  background: var(--accent-solid);
  color: #fff;
}
.card-tag--more {
  cursor: default;
  color: var(--accent-color);
}
.card-tag--more:hover {
  background: var(--sakura-light);
  color: var(--accent-color);
}

.empty {
  text-align: center;
  padding: 60px 0;
  color: var(--vp-c-text-3);
}

@media (max-width: 720px) {
  .blog-list-section { padding: 22px 0; }
  .section-heading { margin-bottom: 20px; }
  .post-card { animation-duration: 0.45s; }
  .card-title { min-height: auto; }
  .card-excerpt { min-height: auto; }
}

@media (min-width: 1280px) {
  :global(.posts-index-page) .post-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
  }

  :global(.posts-index-page) .card-body {
    padding: 20px;
  }
}
</style>
