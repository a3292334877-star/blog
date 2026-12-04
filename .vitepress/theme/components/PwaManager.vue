<script setup lang="ts">
import { onMounted } from 'vue'

// PWA 管理组件：不渲染任何可见内容，仅在客户端挂载后完成三件事——
// 1. 注入 <link rel="manifest">、theme-color、apple-touch-icon 等头部标签；
// 2. 仅在生产环境注册 /sw.js（本地开发绝不注册，避免缓存干扰热更新）；
// 3. 监听 SW 更新，发现新版本时在控制台提示刷新（不强制接管，保持保守）。

const ensureMeta = (): void => {
  const head = document.head
  const upsert = (tag: string, attrs: Record<string, string>): void => {
    const selector = `${tag}[data-pwa]`
    if (head.querySelector(selector)) return
    const el = document.createElement(tag)
    el.setAttribute('data-pwa', '')
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value)
    head.appendChild(el)
  }
  upsert('link', { rel: 'manifest', href: '/manifest.webmanifest' })
  // 站点已在 config.mts 的 head 里声明 theme-color，这里只在缺失时补，
  // 避免同一页面出现两个取值不同的 theme-color 标签。
  if (!head.querySelector('meta[name="theme-color"]')) {
    upsert('meta', { name: 'theme-color', content: '#c13f57' })
  }
  upsert('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
  upsert('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' })
  upsert('link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' })
}

const registerSW = async (): Promise<void> => {
  if (!import.meta.env.PROD) return
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  // 本地 preview 也是生产模式，但注册 SW 会缓存本地资源、干扰调试。
  const host = location.hostname
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          console.info('[pwa] 新版本已就绪，刷新页面即可更新')
        }
      })
    })
  } catch (err) {
    console.warn('[pwa] Service Worker 注册失败：', err)
  }
}

onMounted(() => {
  ensureMeta()
  void registerSW()
})
</script>

<template>
  <div style="display: none" aria-hidden="true" />
</template>
