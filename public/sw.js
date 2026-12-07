// 主站 Service Worker：页面导航网络优先 + 哈希产物缓存优先 + 固定资源网络优先。
// 设计原则：
// 1. 只接管同源 GET 请求；跨域请求（Supabase / Giscus / 统计）一律放行。
// 2. 不缓存非 200 或 opaque 响应，绝不拦截 POST 等非 GET 请求。
// 3. 完全忽略 /translate/ 路径：轻译应用有自己的 SW（/translate/sw.js，作用域更长、
//    优先接管其页面），主站 SW 对这些请求直接 return，避免双重缓存或抢答破坏其离线逻辑。
// 4. 预缓存仅保留最小核心外壳（不预拉 512px 大图标，按需安装时再下载）。
const CACHE = "sakiko-main-v2";
const SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png"
];

// Vite 构建产物带 8 位内容哈希（如 /assets/app.DmIuLBN4.js），内容不可变，直接命中缓存即可。
const IMMUTABLE_ASSET_RE = /^\/assets\/.*\.[a-zA-Z0-9_-]{8}\.(?:js|css|woff2?)$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // 只清理本 SW 自己的历史版本（sakiko-main-*），绝不动 /translate/ 的 qingyi-static-* 缓存。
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

// 离线兜底页：不依赖任何外部资源，自适应浅色与深色系统主题。
function offlineResponse() {
  const html =
    "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<title>离线中 · Sakikoの博客</title>" +
    "<style>:root{--bg:#fff4f6;--fg:#c13f57;--sub:#d97a8c;--btn:#fff;--bd:#f5b8c4}" +
    "@media(prefers-color-scheme:dark){:root{--bg:#1a1620;--fg:#ef8fa2;--sub:#c4bdcb;--btn:#251f2e;--bd:rgba(245,184,196,.25)}}" +
    "body{margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;background:var(--bg);color:var(--fg);font-family:system-ui,sans-serif;text-align:center}" +
    "a{display:inline-block;padding:10px 22px;border-radius:999px;background:var(--btn);border:1px solid var(--bd);color:var(--fg);text-decoration:none;font-weight:600}</style></head>" +
    "<body><div style=\"padding:48px 28px\"><div style=\"font-size:44px\">🌸</div>" +
    "<h1 style=\"font-size:22px;margin:16px 0 8px\">当前处于离线状态</h1>" +
    "<p style=\"margin:0;color:var(--sub);font-size:14px\">网络恢复后即可继续浏览，已访问过的页面仍可离线阅读。</p>" +
    "<p style=\"margin-top:24px\"><a href=\"/\">返回首页</a></p>" +
    "</div></body></html>";
  return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function cachePutSafe(request, response) {
  if (response.ok && response.type === "basic") {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/translate" || url.pathname.startsWith("/translate/")) return;
  if (url.pathname === "/sw.js") return;

  // 页面导航：网络优先；离线时精确匹配 → 忽略查询参数匹配（如 /tags/?q=...）→ 离线提示页。
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          cachePutSafe(request, response);
          return response;
        })
        .catch(() =>
          caches.match(request).then((exact) => {
            if (exact) return exact;
            return caches.match(url.pathname).then((byPath) => {
              if (byPath) return byPath;
              if (url.pathname === "/") {
                return caches.match("/").then((home) => home || offlineResponse());
              }
              return offlineResponse();
            });
          })
        )
    );
    return;
  }

  // Range 请求（音乐/视频流）必须直连网络：缓存 206 分片会破坏后续播放。
  if (request.headers.has("range")) return;

  // 带内容哈希的构建产物不可变：缓存优先，命中后不再发起冗余后台请求。
  if (IMMUTABLE_ASSET_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            cachePutSafe(request, response);
            return response;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  // 无内容哈希的固定 URL（音乐、歌词、图片、manifest）采用网络优先，避免旧文件长期滞留。
  const isFixedAsset = /\.(?:mp3|lrc|json|webmanifest|webp|png|jpg|jpeg|svg|ico)$/i.test(url.pathname);
  if (isFixedAsset) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          cachePutSafe(request, response);
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error()))
    );
    return;
  }

  // 其余同源资源（如 /vp-icons.css 等无哈希样式）：SWR，离线未命中时兜底 Response.error() 防止返回 undefined。
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          cachePutSafe(request, response);
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});
