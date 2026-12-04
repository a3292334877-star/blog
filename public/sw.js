// 主站 Service Worker：网络优先（页面导航）+ Stale-While-Revalidate（静态资源）。
// 设计原则：
// 1. 只接管同源 GET 请求；跨域请求（Supabase / Giscus / Google Fonts / 统计）一律放行。
// 2. 不缓存非 200 或 opaque 响应，绝不拦截 POST 等非 GET 请求。
// 3. 完全忽略 /translate/ 路径：轻译应用有自己的 SW（/translate/sw.js，作用域更长、
//    优先接管其页面），主站 SW 对这些请求直接 return，避免双重缓存或抢答破坏其离线逻辑。
// 4. 不硬编码带 hash 的构建产物文件名，预缓存仅包含永远正确的最小外壳。
const CACHE = "sakiko-main-v1";
const SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  // 预缓存最小外壳：首页 HTML、manifest 与图标。单项失败不阻塞安装（容错）。
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => {})))
    )
  );
  // skipWaiting 是安全的：缓存名带版本号，旧缓存在 activate 清理；
  // 新 SW 接管后页面资源走网络优先 / SWR，可立即自愈，静态博客无长事务可被打断。
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // 清理旧版本缓存，随后接管作用域内未受控的页面。
  // 只清理本 SW 自己的历史版本（同前缀），绝不能动 /translate/ 的 qingyi-static-* 缓存。
  // clients.claim 只会认领主站作用域内的 client；/translate/ 作用域更长、
  // 由轻译自己的 SW 优先控制，不会被这里抢占。
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("sakiko-main-") && key !== CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// 离线兜底页：不依赖任何外部资源，内联样式与站点樱花配色保持一致。
function offlineResponse() {
  const html =
    "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<title>离线中 · Sakikoの博客</title></head>" +
    "<body style=\"margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;" +
    "background:#fff4f6;color:#c13f57;font-family:system-ui,sans-serif;text-align:center\">" +
    "<div style=\"padding:48px 28px\"><div style=\"font-size:44px\">🌸</div>" +
    "<h1 style=\"font-size:22px;margin:16px 0 8px\">当前处于离线状态</h1>" +
    "<p style=\"margin:0;color:#d97a8c;font-size:14px\">网络恢复后即可继续浏览，已访问过的页面仍可离线阅读。</p>" +
    "<p style=\"margin-top:24px\"><a href=\"/\" style=\"display:inline-block;padding:10px 22px;border-radius:999px;" +
    "background:#fff;border:1px solid #f5b8c4;color:#c13f57;text-decoration:none;font-weight:600\">返回首页</a></p>" +
    "</div></body></html>";
  return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // 跨域请求（Supabase、Giscus、Google Fonts、统计等）完全放行，不缓存、不代理。
  if (url.origin !== self.location.origin) return;
  // 轻译应用路径与其自身的 SW 脚本一律忽略，交给 /translate/sw.js 处理。
  if (url.pathname === "/translate" || url.pathname.startsWith("/translate/")) return;
  // 不缓存 SW 脚本自身，保证更新检查始终直连网络。
  if (url.pathname === "/sw.js") return;

  // 页面导航：网络优先，离线回退缓存 → 首页缓存 → 内联离线页。
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            // 只有请求本身就是首页时才回退首页缓存；
            // 其他未缓存文章必须明确提示离线不可用，而不是静默渲染首页。
            if (url.pathname === "/") return caches.match("/").then((home) => home || offlineResponse());
            return offlineResponse();
          })
        )
    );
    return;
  }

  // 同源静态资源：Stale-While-Revalidate，先回缓存再后台更新。
  // Range 请求（音乐/视频流）必须直连网络：缓存 206 分片会破坏后续播放。
  if (request.headers.has("range")) return;

  // 无内容哈希的固定 URL（音乐、歌词、图片、manifest）改用网络优先，
  // 否则 SWR 会让新部署的版本长期不可见。
  const isFixedAsset = /\.(?:mp3|lrc|json|webmanifest|webp|png|jpg|jpeg|svg|ico)$/i.test(url.pathname)
  if (isFixedAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {})
          }
          return response
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error()))
    )
    return
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          // 仅缓存同源 200 基础响应；opaque / 重定向 / 错误一律不落盘。
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
