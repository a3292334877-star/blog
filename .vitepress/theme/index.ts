import DefaultTheme from 'vitepress/theme-without-fonts'
import { createVNode, defineAsyncComponent, render } from 'vue'
import Layout from './Layout.vue'
import PwaManager from './components/PwaManager.vue'
import './custom.css'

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

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    // PWA：把 PwaManager 渲染到独立的容器节点上（主 app 已由 VitePress 挂载，
    // 不能再次调用 app.mount）。组件内部在 onMounted 里注入 manifest 头部标签
    // 并注册 /sw.js，这里只需保证它在客户端被渲染一次。
    if (typeof document !== 'undefined') {
      const mountPwa = (): void => {
        // HMR / 重复执行 enhanceApp 时避免重复挂载。
        if (document.querySelector('[data-pwa-root]')) return
        const container = document.createElement('div')
        container.setAttribute('data-pwa-root', '')
        document.body.appendChild(container)
        render(createVNode(PwaManager), container)
      }
      // enhanceApp 在挂载前执行；等微任务/首帧后再渲染，确保不影响 SSR 水合。
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => mountPwa(), { once: true })
      } else {
        Promise.resolve().then(mountPwa)
      }
    }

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
  },
}
