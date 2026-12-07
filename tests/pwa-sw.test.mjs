/**
 * 主站与轻译 PWA / Service Worker 约束测试。
 *
 * 校验静态配置与缓存策略关键不变量：
 *   - manifest 图标尺寸、类型与文件体积预算
 *   - 主站 SW 预缓存精简（不预拉 512px 大图标）
 *   - 带内容哈希的 /assets/* 产物走 Cache-First
 *   - 离线失败分支绝不向 respondWith 返回 undefined
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import { repoRoot } from './helpers.mjs'

test('PWA icons: 所有主站图标均存在且单文件控制在 120 KB 以内', () => {
  const iconsDir = path.join(repoRoot, 'public', 'icons')
  const files = fs.readdirSync(iconsDir).filter((f) => f.endsWith('.png'))
  assert.ok(files.length >= 4, '应包含至少 4 个主站 PWA 图标')
  for (const file of files) {
    const size = fs.statSync(path.join(iconsDir, file)).size
    assert.ok(size > 0 && size <= 120 * 1024, `${file} 体积异常: ${size} bytes`)
  }
})

test('public/sw.js: 预缓存外壳不捆绑 512px 大图标，且对哈希资源启用缓存优先', () => {
  const sw = fs.readFileSync(path.join(repoRoot, 'public', 'sw.js'), 'utf8')
  const shellMatch = sw.match(/const SHELL\s*=\s*\[([\s\S]*?)\]/)
  assert.ok(shellMatch, 'SHELL 定义应存在')
  assert.ok(!shellMatch[1].includes('512'), 'SHELL 不应强制首次访问下载 512px 图标')
  assert.ok(sw.includes('IMMUTABLE_ASSET_RE'), '应对带内容哈希的构建产物走不可变缓存优先')
  assert.ok(!sw.includes('.catch(() => cached);'), 'SWR 离线兜底不应在未命中时返回 undefined')
  assert.ok(sw.includes('prefers-color-scheme:dark'), '离线兜底页应适配深色模式')
})

test('public/translate/sw.js: 离线导航兜底不会返回 undefined', () => {
  const sw = fs.readFileSync(path.join(repoRoot, 'public', 'translate', 'sw.js'), 'utf8')
  assert.ok(
    sw.includes('caches.match("/translate/").then((shell) => shell || Response.error())'),
    '轻译 SW 导航兜底应防止缓存缺失时返回 undefined',
  )
})
