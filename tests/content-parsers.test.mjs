/**
 * content-parsers.mjs 测试：用仓库真实数据文件断言解析不变量。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { parseAnime, parseShuoshuo, parseProjects } from '../.vitepress/content-parsers.mjs'
import { repoRoot } from './helpers.mjs'

test('parseAnime: 仓库真实数据返回非空且结构正确', () => {
  const items = parseAnime(repoRoot)
  assert.ok(items.length > 0, '应解析出追番条目')
  for (const item of items) {
    assert.ok(typeof item.name === 'string' && item.name.length > 0, `name 非空: ${item.name}`)
    assert.ok(Number.isInteger(item.year) && item.year >= 1900 && item.year <= 2100, `year 合理: ${item.year}`)
    assert.ok(Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5, `rating 1-5: ${item.rating}`)
    assert.equal(typeof item.remark, 'string')
    assert.equal(typeof item.isKyoAni, 'boolean')
    assert.ok(Array.isArray(item.tags), 'tags 是数组')
  }
})

test('parseAnime: 缺失目录返回空数组而非抛错', () => {
  assert.deepEqual(parseAnime('/nonexistent/path/that/does/not/exist'), [])
})

test('parseAnime: 4 列表格的标签被正确拆分', () => {
  // 仓库中已知存在 4 列条目（紫罗兰永恒花园），校验 tags 被切分为数组。
  const items = parseAnime(repoRoot)
  const violet = items.find((it) => it.name.includes('紫罗兰'))
  if (violet) {
    assert.ok(violet.tags.length > 0, '紫罗兰应有标签')
    assert.ok(violet.isKyoAni, '紫罗兰应识别为京阿尼')
  }
})

test('parseShuoshuo: 仓库真实数据返回非空且按日期倒序', () => {
  const items = parseShuoshuo(repoRoot)
  assert.ok(items.length > 0, '应解析出说说条目')
  for (let i = 1; i < items.length; i += 1) {
    assert.ok(items[i - 1].date >= items[i].date, `倒序: ${items[i - 1].date} >= ${items[i].date}`)
  }
})

test('parseShuoshuo: 每条结构完整', () => {
  const items = parseShuoshuo(repoRoot)
  for (const item of items) {
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(item.date), `date 格式: ${item.date}`)
    assert.ok(/^\d{4}$/.test(item.year), `year 格式: ${item.year}`)
    assert.ok(typeof item.displayDate === 'string' && item.displayDate.includes('月'), `displayDate: ${item.displayDate}`)
    assert.ok(Number.isInteger(item.timestamp), 'timestamp 为整数')
    assert.ok(typeof item.content === 'string' && item.content.length > 0, 'content 非空')
    assert.ok(typeof item.tag === 'string' && item.tag.length > 0, `tag 非空: ${item.tag}`)
    assert.ok(['daily', 'study', 'milestone', 'mood'].includes(item.tagType), `tagType 合法: ${item.tagType}`)
  }
})

test('parseShuoshuo: 缺失目录返回空数组', () => {
  assert.deepEqual(parseShuoshuo('/nonexistent/path/that/does/not/exist'), [])
})

test('parseProjects: 仓库真实数据返回非空且按日期倒序', () => {
  const items = parseProjects(repoRoot)
  assert.ok(items.length > 0, '应解析出项目条目')
  for (let i = 1; i < items.length; i += 1) {
    assert.ok(items[i - 1].date >= items[i].date, `倒序: ${items[i - 1].date} >= ${items[i].date}`)
  }
})

test('parseProjects: 每条结构完整', () => {
  const items = parseProjects(repoRoot)
  for (const item of items) {
    assert.ok(typeof item.title === 'string' && item.title.length > 0, `title 非空: ${item.title}`)
    assert.ok(typeof item.slug === 'string' && item.slug.length > 0, `slug 非空: ${item.slug}`)
    assert.ok(Number.isInteger(item.date) && item.date > 0, `date 为正整数: ${item.date}`)
    assert.equal(typeof item.cover, 'string')
    assert.equal(typeof item.desc, 'string')
    assert.ok(Array.isArray(item.tags), 'tags 是数组')
  }
})

test('parseProjects: 缺失目录返回空数组', () => {
  assert.deepEqual(parseProjects('/nonexistent/path/that/does/not/exist'), [])
})

test('parseProjects: tags 字符串不被逐字符拆开', () => {
  // 仓库真实项目 frontmatter 中 tags 均为数组；这里断言解析结果不会出现单字符标签。
  const items = parseProjects(repoRoot)
  for (const item of items) {
    for (const tag of item.tags) {
      assert.ok(tag.length > 1, `标签应非单字符: ${tag} (in ${item.slug})`)
    }
  }
})
