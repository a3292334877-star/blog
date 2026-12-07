// 缓存版本随发布提升：activate 时清掉旧缓存，保证静态资源及时更新。
const CACHE = "qingyi-static-v6";
const SHELL = [
  "/translate/",
  "/translate/index.html",
  "/translate/app.css",
  "/translate/app.js",
  "/translate/manifest.webmanifest",
  "/translate/icons/icon-192.png",
  "/translate/icons/icon-512.png",
  "/translate/icons/icon-maskable-512.png",
  "/translate/icons/apple-touch-icon.png"
];
const CORE_SHELL = SHELL.filter((url) => !url.includes("/icons/"));
const OPTIONAL_ASSETS = SHELL.filter((url) => url.includes("/icons/"));

self.addEventListener("install", (event) => {
  // 核心外壳原子缓存，保证离线页面结构与脚本完整；图标等非核心资源允许单独容错。
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await cache.addAll(CORE_SHELL);
      await Promise.all(OPTIONAL_ASSETS.map((url) => cache.add(url).catch(() => {})));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // 清理旧版本缓存，并在清理完成后接管未受控的页面。
  // 只清理轻译自己的历史版本：CacheStorage 在整个 origin 共享，
  // 若无前缀过滤会把主站 SW 的 sakiko-main-* 缓存一并删除。
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((key) => key.startsWith("qingyi-static-") && key !== CACHE)
        .map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  // 只接管轻译自身作用域内的请求：主站页面与 SW 脚本本身放行给浏览器，
  // 避免主站离线时被 SW 兜底成 Response.error() 或缓存住 SW 文件。
  // 同时覆盖无尾斜杠的 /translate（离线时也能回退到缓存的应用外壳）。
  const inScope = url.pathname === "/translate" || url.pathname.startsWith("/translate/");
  if (!inScope || url.pathname === "/translate/sw.js") return;

  // 网络优先：在线时拿到最新版本并顺手回填缓存；
  // 离线时回退到缓存，仅页面导航请求兜底到应用外壳。
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          // 回填失败不影响响应本身（例如配额写满时静默降级）。
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === "navigate") {
            return caches.match("/translate/").then((shell) => shell || Response.error());
          }
          return Response.error();
        })
      )
  );
});
