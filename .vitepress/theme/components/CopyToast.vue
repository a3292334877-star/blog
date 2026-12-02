<template>
  <Transition name="copy-toast">
    <div v-if="visible" class="copy-toast" aria-hidden="true">✓ 代码已复制</div>
  </Transition>
  <!-- 常驻的读屏播报区：动态插入会漏播，常驻后更新文本才能稳定触发 aria-live -->
  <div class="copy-toast-sr" role="status" aria-live="polite" aria-atomic="true">{{ announcement }}</div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'

const visible = ref(false)
const announcement = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function onClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null
  if (!target?.closest('.vp-doc button.copy')) return
  visible.value = true
  // 先清空再写入，保证连续点击时读屏能重复播报
  announcement.value = ''
  void nextTick(() => { announcement.value = '代码已复制' })
  clearTimeout(timer)
  timer = setTimeout(() => {
    visible.value = false
    announcement.value = ''
  }, 1600)
}

onMounted(() => document.addEventListener('click', onClick))
onUnmounted(() => {
  document.removeEventListener('click', onClick)
  clearTimeout(timer)
})
</script>

<style scoped>
.copy-toast { position: fixed; right: 24px; bottom: 88px; z-index: 1002; padding: 10px 14px; border-radius: 12px; color: #fff; background: rgba(36, 42, 48, .92); box-shadow: 0 8px 28px rgba(0,0,0,.2); font-size: 13px; }
.copy-toast-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
@media (max-width: 640px) {
  .copy-toast { right: 16px; bottom: 76px; }
}
.copy-toast-enter-active, .copy-toast-leave-active { transition: opacity .2s, transform .2s; }
.copy-toast-enter-from, .copy-toast-leave-to { opacity: 0; transform: translateY(8px); }
</style>
