<template>
  <!-- 纯视觉进度条，滚动位置已由浏览器滚动条传达，对读屏隐藏避免干扰 -->
  <div class="reading-progress" aria-hidden="true" :style="{ width: progress + '%' }" />
</template>

<script setup lang="ts">
import { useWindowScroll } from '../composables/useWindowScroll'

const { progress } = useWindowScroll()
</script>

<style scoped>
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 3px;
  background: var(--accent-color);
  z-index: 1001;
  transition: width 0.15s linear;
  border-radius: 0 2px 2px 0;
}
</style>
