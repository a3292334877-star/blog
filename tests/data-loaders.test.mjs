/**
 * anime.data.mjs / shuoshuo.data.mjs 数据加载器测试。
 *
 * 加载器导出 { watch, load() }；load() 内部调用 process.cwd()，
 * 因此在测试中临时把 cwd 切到仓库根，再恢复。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import animeLoader from '../.vitepress/anime.data.mjs'
import shuoshuoLoader from '../.vitepress/shuoshuo.data.mjs'
import { repoRoot } from './helpers.mjs'

test('anime.data: watch 指向 anime 目录', () => {
  assert.ok(Array.isArray(animeLoader.watch))
  assert.ok(animeLoader.watch.some((w) => w.startsWith('anime/')))
})

test('anime.data: load() 返回与 parseAnime 一致的结构', () => {
  const prev = process.cwd()
  process.chdir(repoRoot)
  try {
    const items = animeLoader.load()
    assert.ok(Array.isArray(items) && items.length > 0, '应返回追番条目')
    for (const item of items) {
      assert.ok(typeof item.name === 'string' && item.name.length > 0)
      assert.ok(Number.isInteger(item.year))
    }
  } finally {
    process.chdir(prev)
  }
})

test('shuoshuo.data: watch 指向 shuoshuo 目录', () => {
  assert.ok(Array.isArray(shuoshuoLoader.watch))
  assert.ok(shuoshuoLoader.watch.some((w) => w.startsWith('shuoshuo/')))
})

test('shuoshuo.data: load() 返回条目且字段对齐', () => {
  const prev = process.cwd()
  process.chdir(repoRoot)
  try {
    const items = shuoshuoLoader.load()
    assert.ok(Array.isArray(items) && items.length > 0, '应返回说说条目')
    for (const item of items) {
      assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(item.date), `date 格式: ${item.date}`)
      assert.ok(typeof item.content === 'string' && item.content.length > 0)
      assert.ok(['daily', 'study', 'milestone', 'mood'].includes(item.tagType))
    }
  } finally {
    process.chdir(prev)
  }
})
