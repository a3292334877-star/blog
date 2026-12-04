/**
 * site.constants.mjs 测试：站点常量与 URL 构造函数。
 *
 * site.data.mjs 的 load() 依赖 Date.now() 与 git 环境，不适合做确定性单测，
 * 这里只测其导入不抛错，并断言它导出了 watch/load 结构。
 * CJK 正则行为通过 site.constants 的纯函数间接覆盖；post-utils 已直接覆盖 CJK 计数。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  SITE,
  SITE_URL,
  absoluteUrl,
  absoluteAsset,
  toSocialImage,
} from '../.vitepress/site.constants.mjs'
import siteLoader from '../.vitepress/site.data.mjs'

test('SITE: 被冻结且字段完整', () => {
  assert.ok(Object.isFrozen(SITE))
  assert.ok(typeof SITE.title === 'string' && SITE.title.length > 0)
  assert.ok(typeof SITE.origin === 'string' && /^https?:\/\//.test(SITE.origin))
  assert.ok(typeof SITE.base === 'string')
  assert.ok(typeof SITE.repository === 'string' && SITE.repository.includes('/'))
})

test('SITE_URL: origin + base 去尾斜杠', () => {
  assert.ok(SITE_URL.startsWith(SITE.origin))
  assert.ok(!SITE_URL.endsWith('//'))
})

test('absoluteUrl: 拼接站点绝对 URL', () => {
  assert.equal(absoluteUrl('posts/a'), `${SITE_URL}/posts/a`)
  assert.equal(absoluteUrl('/posts/a'), `${SITE_URL}/posts/a`)
  assert.equal(absoluteUrl(), `${SITE_URL}/`)
  assert.equal(absoluteUrl(''), `${SITE_URL}/`)
})

test('absoluteAsset: 基于 origin 拼接资源', () => {
  assert.equal(absoluteAsset('avatar.webp'), `${SITE.origin}/avatar.webp`)
  assert.equal(absoluteAsset('/avatar.webp'), `${SITE.origin}/avatar.webp`)
})

test('toSocialImage: 矢量封面映射为光栅化分享图', () => {
  const out = toSocialImage('/covers/hello-world.svg')
  assert.equal(out.path, '/og/hello-world.webp')
  assert.equal(out.rasterized, true)
})

test('toSocialImage: 非封面路径原样返回且 rasterized=false', () => {
  const out = toSocialImage('/images/x.webp')
  assert.equal(out.path, '/images/x.webp')
  assert.equal(out.rasterized, false)
})

test('toSocialImage: null/undefined 归一为空串', () => {
  const out = toSocialImage(null)
  assert.equal(out.path, '')
  assert.equal(out.rasterized, false)
})

test('site.data: 导出 watch 与 load', () => {
  assert.ok(Array.isArray(siteLoader.watch))
  assert.equal(typeof siteLoader.load, 'function')
})
