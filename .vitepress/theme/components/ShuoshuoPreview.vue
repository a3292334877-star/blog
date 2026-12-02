<template>
  <section class="home-preview shuoshuo-preview" aria-label="碎碎念">
    <h2 class="section-heading">
      <span class="icon" aria-hidden="true">💬</span> 碎碎念
      <a :href="resolveSitePath('shuoshuo/')" class="more-link">全部 →</a>
    </h2>

    <div class="shuoshuo-list">
      <article
        v-for="(s, i) in shuoshuo"
        :key="s.date + '-' + i"
        class="shuoshuo-item"
        :style="{ animationDelay: i * 100 + 'ms' }"
      >
        <div class="bubble">
          <div class="bubble-text">{{ s.content }}</div>
          <time class="bubble-date" :datetime="s.date">{{ s.date }}</time>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { resolveSitePath } from '../utils'
// @ts-expect-error VitePress 在构建时注入 data 导出，.mjs 源文件里没有这个具名导出。
import { data } from '../../home.data.mjs'

// 防御性截取前 3 条（数据源已截断）；同日可能有多条，key 加索引保证稳定
const shuoshuo = data.shuoshuo.slice(0, 3)
</script>

<style scoped>
.home-preview {
  max-width: 1180px;
  margin: 0 auto;
  padding: clamp(44px, 6vw, 76px) 24px;
}

.section-heading {
  font-size: 22px;
  margin-bottom: 24px;
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.more-link {
  margin-left: auto;
  font-size: 13px;
  font-weight: 400;
  color: var(--vp-c-text-3);
  transition: color 0.2s;
}
.more-link:hover { color: var(--accent-color); }

.shuoshuo-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.shuoshuo-item {
  opacity: 0;
  transform: translateX(-16px);
  animation: shuoshuo-in 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
@keyframes shuoshuo-in {
  to { opacity: 1; transform: translateX(0); }
}

.bubble {
  position: relative;
  padding: 16px 20px;
  background: linear-gradient(135deg, var(--sakura-light), var(--vp-c-bg));
  border: 1px solid var(--sakura-pink);
  border-radius: 4px 18px 18px 18px;
  transition: transform 0.3s, box-shadow 0.3s;
}
.bubble:hover {
  transform: translateX(4px);
  box-shadow: 0 6px 20px rgba(245,184,196,0.25);
}
/* 气泡左侧尖角 */
.bubble::before {
  content: '';
  position: absolute;
  left: -8px; top: 14px;
  width: 0; height: 0;
  border: 7px solid transparent;
  border-right-color: var(--sakura-pink);
}
.bubble::after {
  content: '';
  position: absolute;
  left: -6px; top: 15px;
  width: 0; height: 0;
  border: 6px solid transparent;
  border-right-color: var(--sakura-light);
}

.bubble-text {
  font-size: 14px;
  line-height: 1.7;
  color: var(--vp-c-text-1);
}

.bubble-date {
  font-size: 12px;
  color: var(--vp-c-text-3);
  margin-top: 8px;
  font-family: var(--vp-font-family-mono);
}
</style>
