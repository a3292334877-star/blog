import { onMounted, onUnmounted, ref } from 'vue'

const scrollY = ref(0)
const progress = ref(0)

let subscriberCount = 0
let ticking = false
let frameId = 0

function updateScrollMetrics() {
  const top = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  scrollY.value = top
  progress.value = docHeight > 0 ? Math.min((top / docHeight) * 100, 100) : 0
}

function onViewportChange() {
  if (ticking) return
  ticking = true
  frameId = requestAnimationFrame(() => {
    updateScrollMetrics()
    ticking = false
    frameId = 0
  })
}

/** Share a single passive window scroll/resize listener across layout components. */
export function useWindowScroll() {
  onMounted(() => {
    if (subscriberCount === 0) {
      updateScrollMetrics()
      window.addEventListener('scroll', onViewportChange, { passive: true })
      window.addEventListener('resize', onViewportChange, { passive: true })
    }
    subscriberCount += 1
  })

  onUnmounted(() => {
    subscriberCount = Math.max(0, subscriberCount - 1)
    if (subscriberCount === 0) {
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('resize', onViewportChange)
      // 取消可能仍在排队的 rAF，并复位节流标记，避免下次订阅前状态卡住
      if (frameId) {
        cancelAnimationFrame(frameId)
        frameId = 0
      }
      ticking = false
    }
  })

  return { scrollY, progress }
}
