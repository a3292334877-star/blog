import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import matter from 'gray-matter'
import { SITE } from '../.vitepress/site.constants.mjs'
import { parseAnime, parseShuoshuo } from '../.vitepress/content-parsers.mjs'

const root = resolve(import.meta.dirname, '..')
const errors = []

function fail(message) {
  errors.push(message)
}

function filesUnder(directory) {
  if (!existsSync(directory)) return []
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? filesUnder(path) : [path]
  })
}

function checkLocalAsset(source, label) {
  if (!source || /^(?:https?:|data:)/.test(source)) return
  const sitePath = source.startsWith(SITE.base) ? source.slice(SITE.base.length) : source
  const relativePath = sitePath.replace(/^\//, '')
  const target = join(root, 'public', relativePath)
  if (!existsSync(target)) fail(`${label}: missing public/${relativePath}`)
  else if (statSync(target).size === 0) fail(`${label}: empty public/${relativePath}`)
}

const postsDir = join(root, 'posts')
const slugs = new Set()
for (const file of filesUnder(postsDir).filter((path) => extname(path) === '.md')) {
  if (file === join(postsDir, 'index.md')) continue
  const name = relative(root, file).replaceAll('\\', '/')
  let parsed
  try {
    parsed = matter(readFileSync(file, 'utf8'))
  } catch (error) {
    fail(`${name}: invalid frontmatter (${error.message})`)
    continue
  }
  const { data, content } = parsed
  if (typeof data.title !== 'string' || !data.title.trim()) fail(`${name}: missing title`)
  if (!data.date || Number.isNaN(new Date(data.date).valueOf())) fail(`${name}: invalid date`)
  if (data.tags != null && !Array.isArray(data.tags)) fail(`${name}: tags should be an array`)
  // 不能按 '/' 切分：Windows 上路径分隔符是 '\\'，会把整条绝对路径当成 slug。
  const slug = basename(file).replace(/\.md$/, '')
  if (slugs.has(slug)) fail(`${name}: duplicate slug "${slug}"`)
  slugs.add(slug)
  const cover = data.cover === false ? null : (data.cover || `/covers/${slug}.svg`)
  if (cover) checkLocalAsset(String(cover), `${name} cover`)

  // 正文里的站内相对链接 / 图片很容易写错路径，构建后就是 404，提前拦截。
  // 站点绝对路径（/posts/... 这类）对应的是 VitePress 路由而非 public 资源，
  // 由 scripts/check-build.mjs 在构建产物里统一校验。
  const sourceDir = dirname(file)
  for (const match of content.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const target = match[1]
    if (/^(?:[a-z]+:|#|mailto:|tel:)/i.test(target)) continue
    if (target.startsWith('.')) {
      const resolved = join(sourceDir, target)
      if (!existsSync(resolved)) fail(`${name}: broken relative link "${target}"`)
    }
  }
}

// 文章引用的封面 SVG 会光栅化成社交分享图（/og/<name>.webp），缺图时链接预览是空白。
for (const slug of slugs) {
  const coverPath = join(root, 'public', 'covers', `${slug}.svg`)
  if (existsSync(coverPath) && !existsSync(join(root, 'public', 'og', `${slug}.webp`))) {
    fail(`public/og/${slug}.webp: missing (run scripts/generate-og-images.mjs)`)
  }
}

for (const section of ['projects', 'learn']) {
  const dir = join(root, section)
  if (!existsSync(dir)) continue
  for (const file of filesUnder(dir).filter((path) => extname(path) === '.md')) {
    const name = relative(root, file).replaceAll('\\', '/')
    let data
    try {
      data = matter(readFileSync(file, 'utf8')).data
    } catch (error) {
      fail(`${name}: invalid frontmatter (${error.message})`)
      continue
    }
    if (typeof data.title !== 'string' || !data.title.trim()) fail(`${name}: missing title`)
    // projects 的 tags 与文章一致要求为数组，写成字符串会在前端被逐字符拆开。
    if (data.tags != null && !Array.isArray(data.tags)) fail(`${name}: tags should be an array`)
  }
}

const modelPath = join(root, 'public', 'live2d', 'model.json')
try {
  const model = JSON.parse(readFileSync(modelPath, 'utf8'))
  const references = [model.model, model.physics, ...(model.textures ?? [])]
  for (const reference of references) {
    if (!reference) continue
    const target = join(dirname(modelPath), reference)
    const label = `Live2D ${relative(root, target).replaceAll('\\', '/')}`
    if (!existsSync(target)) fail(`${label}: missing`)
    else if (statSync(target).size === 0) fail(`${label}: empty`)
  }
} catch (error) {
  fail(`public/live2d/model.json: ${error.message}`)
}

/** 校验 public 下的站点绝对路径是否存在且非空。 */
function checkPublicPath(sitePath, label) {
  if (!sitePath || !String(sitePath).startsWith('/')) return
  // 站点根路径由 index.md 生成，不对应 public 下的文件。
  if (String(sitePath) === '/') return
  const relativePath = String(sitePath).replace(/^\//, '').replace(/\/$/, '/index.html')
  const target = join(root, 'public', relativePath)
  if (!existsSync(target)) fail(`${label}: missing public/${relativePath}`)
  else if (statSync(target).size === 0) fail(`${label}: empty public/${relativePath}`)
}

// 轻译 PWA：manifest 图标与 service worker 预缓存文件必须真实存在。
checkPublicPath('/music.json', 'music metadata')
checkPublicPath('/music.lrc', 'music lyrics')

const translateManifest = join(root, 'public', 'translate', 'manifest.webmanifest')
try {
  const manifest = JSON.parse(readFileSync(translateManifest, 'utf8'))
  const icons = Array.isArray(manifest.icons) ? manifest.icons : []
  if (!icons.length) fail('translate manifest: missing icons')
  for (const icon of icons) checkPublicPath(icon?.src, 'translate manifest icon')
} catch (error) {
  fail(`public/translate/manifest.webmanifest: ${error.message}`)
}

const serviceWorkerPath = join(root, 'public', 'translate', 'sw.js')
try {
  const source = readFileSync(serviceWorkerPath, 'utf8')
  const shell = source.match(/const SHELL\s*=\s*\[([\s\S]*?)\]/)
  if (!shell) fail('public/translate/sw.js: SHELL list not found')
  else {
    for (const entry of shell[1].matchAll(/["']([^"']+)["']/g)) {
      checkPublicPath(entry[1], 'translate service worker shell')
    }
  }
} catch (error) {
  fail(`public/translate/sw.js: ${error.message}`)
}

// 主站 PWA：manifest 图标与根 service worker 预缓存同样必须真实存在。
const siteManifest = join(root, 'public', 'manifest.webmanifest')
try {
  const manifest = JSON.parse(readFileSync(siteManifest, 'utf8'))
  const icons = Array.isArray(manifest.icons) ? manifest.icons : []
  if (!icons.length) fail('site manifest: missing icons')
  for (const icon of icons) checkPublicPath(icon?.src, 'site manifest icon')
} catch (error) {
  fail(`public/manifest.webmanifest: ${error.message}`)
}

const rootServiceWorkerPath = join(root, 'public', 'sw.js')
try {
  const source = readFileSync(rootServiceWorkerPath, 'utf8')
  const shell = source.match(/const SHELL\s*=\s*\[([\s\S]*?)\]/)
  if (!shell) fail('public/sw.js: SHELL list not found')
  else {
    for (const entry of shell[1].matchAll(/["']([^"']+)["']/g)) {
      checkPublicPath(entry[1], 'site service worker shell')
    }
  }
} catch (error) {
  fail(`public/sw.js: ${error.message}`)
}

// 两个 SW 共用同一个 origin 的 CacheStorage，activate 清理必须按各自前缀过滤。
// 一旦某一侧退化成「删掉所有不等于当前版本的缓存」，就会把另一侧的离线缓存整锅端掉。
const cacheOwnership = [
  { file: 'public/sw.js', prefix: 'sakiko-main-', label: 'site service worker' },
  { file: 'public/translate/sw.js', prefix: 'qingyi-static-', label: 'translate service worker' },
]
for (const { file, prefix, label } of cacheOwnership) {
  try {
    const source = readFileSync(join(root, file), 'utf8')
    const activate = source.match(/addEventListener\(\s*["']activate["'][\s\S]*$/)?.[0] ?? ''
    if (!activate.includes(`startsWith("${prefix}")`)) {
      fail(`${file} (${label}): activate cache cleanup must be scoped to "${prefix}"`)
    }
  } catch (error) {
    fail(`${file}: ${error.message}`)
  }
}

if (!parseAnime(root).length) fail('anime/index.md: no anime entries parsed')
if (!parseShuoshuo(root).length) fail('shuoshuo/index.md: no shuoshuo entries parsed')

if (errors.length) {
  console.error(`Project check failed with ${errors.length} error(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exitCode = 1
} else {
  console.log('Project check passed.')
}
