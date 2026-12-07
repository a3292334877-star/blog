import DefaultTheme from 'vitepress/theme-without-fonts'
import { withBase } from 'vitepress'
import { defineAsyncComponent } from 'vue'
import Layout from './Layout.vue'
import './custom.css'

let swRegisterScheduled = false

function registerMainServiceWorker(): void {
  if (swRegisterScheduled || !import.meta.env.PROD) return
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  // 本地 preview 也是生产模式，但注册 SW 会缓存本地资源、干扰调试。
  const host = window.location.hostname
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return

  swRegisterScheduled = true
  const start = async () => {
    try {
      const reg = await navigator.serviceWorker.register(withBase('/sw.js'), {
        scope: withBase('/'),
      })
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

  // 等页面首屏资源加载完毕后再注册 SW，避免预缓存与首屏关键资源争抢带宽。
  if (document.readyState === 'complete') {
    void start()
  } else {
    window.addEventListener('load', () => { void start() }, { once: true })
  }
}

// 部署后旧页面仍在引用上一版的懒加载 chunk，文件名 hash 已变、旧文件被清理，
// 此时点击搜索等异步组件只会静默失败。捕获 Vite 的预加载错误后自动刷新一次，
// 用 15 秒窗口避免真正的 404 造成刷新循环。
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    const key = 'sakiko:preload-reload'
    try {
      const last = Number(sessionStorage.getItem(key) ?? 0)
      if (Date.now() - last < 15_000) return
      sessionStorage.setItem(key, String(Date.now()))
    } catch {
      // 隐私模式等 sessionStorage 不可用时，仍允许刷新一次。
    }
    window.location.reload()
  })
}

// 仅在个别页面使用的较重组件按需加载，避免全站每个页面都下载它们的代码。
const BlogList = defineAsyncComponent(() => import('./components/BlogList.vue'))
const BlogTimeline = defineAsyncComponent(() => import('./components/BlogTimeline.vue'))
const TagCloud = defineAsyncComponent(() => import('./components/TagCloud.vue'))
const FriendLinks = defineAsyncComponent(() => import('./components/FriendLinks.vue'))
const AnimeList = defineAsyncComponent(() => import('./components/AnimeList.vue'))
const ShuoshuoTimeline = defineAsyncComponent(() => import('./components/ShuoshuoTimeline.vue'))
const OdeDecisionTree = defineAsyncComponent(() => import('./components/OdeDecisionTree.vue'))
const OdeIntegralCurves = defineAsyncComponent(() => import('./components/OdeIntegralCurves.vue'))
const CalculusMethodTree = defineAsyncComponent(() => import('./components/CalculusMethodTree.vue'))
const DerivativeIntegralVisual = defineAsyncComponent(() => import('./components/DerivativeIntegralVisual.vue'))
const MathShowcase = defineAsyncComponent(() => import('./components/MathShowcase.vue'))
const ExampleBox = defineAsyncComponent(() => import('./components/ExampleBox.vue'))
const ExampleSolution = defineAsyncComponent(() => import('./components/ExampleSolution.vue'))
const StepCards = defineAsyncComponent(() => import('./components/StepCards.vue'))
const StepCard = defineAsyncComponent(() => import('./components/StepCard.vue'))
const QuizPanel = defineAsyncComponent(() => import('./components/QuizPanel.vue'))
const DpDecisionTree = defineAsyncComponent(() => import('./components/DpDecisionTree.vue'))
const ConjugationTrainer = defineAsyncComponent(() => import('./components/ConjugationTrainer.vue'))

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    registerMainServiceWorker()

    app.component('BlogList', BlogList)
    app.component('BlogTimeline', BlogTimeline)
    app.component('TagCloud', TagCloud)
    app.component('FriendLinks', FriendLinks)
    app.component('AnimeList', AnimeList)
    app.component('ShuoshuoTimeline', ShuoshuoTimeline)
    app.component('MathShowcase', MathShowcase)
    app.component('ExampleBox', ExampleBox)
    app.component('ExampleSolution', ExampleSolution)
    app.component('StepCards', StepCards)
    app.component('StepCard', StepCard)
    app.component('QuizPanel', QuizPanel)
    app.component('OdeDecisionTree', OdeDecisionTree)
    app.component('OdeIntegralCurves', OdeIntegralCurves)
    app.component('CalculusMethodTree', CalculusMethodTree)
    app.component('DerivativeIntegralVisual', DerivativeIntegralVisual)
    app.component('DpDecisionTree', DpDecisionTree)
    app.component('ConjugationTrainer', ConjugationTrainer)
  },
}
