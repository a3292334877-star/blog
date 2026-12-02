<template>
  <button
    type="button"
    class="back-to-top"
    :class="{ visible: show }"
    :tabindex="show ? 0 : -1"
    :aria-hidden="!show"
    @click="scrollToTop"
    aria-label="回到顶部"
    title="回到顶部"
  >
    <span class="arrow">↑</span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWindowScroll } from '../composables/useWindowScroll'

const { scrollY } = useWindowScroll()
const show = computed(() => scrollY.value > 300)

function scrollToTop() {
  // 尊重系统"减少动态效果"偏好，避免在禁用动画时仍执行平滑滚动
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })

  // 回到顶部后按钮会淡出并移出可访问性树；把焦点交给正文标题，
  // 避免键盘焦点滞留在已隐藏的元素上。
  const target = document.querySelector<HTMLElement>('.doc-title, .vp-doc h1, main h1')
  if (target) {
    const hadTabindex = target.hasAttribute('tabindex')
    if (!hadTabindex) {
      target.setAttribute('tabindex', '-1')
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true })
    }
    target.focus({ preventScroll: true })
  } else if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
}
</script>

<style scoped>
.back-to-top {
  position: fixed;
  bottom: 32px;
  right: 32px;
  z-index: 100;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: translateY(16px);
  pointer-events: none;
  transition: all 0.3s ease;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.back-to-top:hover {
  color: var(--accent-color);
  border-color: var(--accent-color);
  box-shadow: 0 4px 16px rgba(217, 122, 140, 0.28);
}

.back-to-top.visible {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.arrow {
  line-height: 1;
  margin-top: -2px;
}

@media (max-width: 640px) {
  .back-to-top {
    right: 24px;
    bottom: 24px;
    width: 40px;
    height: 40px;
    font-size: 18px;
  }
}
</style>
