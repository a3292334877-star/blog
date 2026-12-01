// 缓存版本随发布提升：activate 时清掉旧缓存，保证静态资源及时更新。
const CACHE = "qingyi-static-v4";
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
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;

  // 网络优先：在线时拿到最新版本并顺手回填缓存；
  // 离线时回退到缓存，仅页面导航请求兜底到应用外壳。
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && url.pathname.startsWith("/translate/")) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === "navigate") return caches.match("/translate/");
          return Response.error();
        })
      )
  );
});
