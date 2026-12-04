/**
 * post-utils.mjs 纯函数测试。
 *
 * 覆盖 inferPostType / toPlainText / estimateReadingTime 的导出 API，
 * 含空串、纯 CJK、围栏代码块、frontmatter 等边界。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  inferPostType,
  toPlainText,
  estimateReadingTime,
} from '../.vitepress/post-utils.mjs'

test('inferPostType: 项目 标签映射为 个人项目', () => {
  assert.equal(inferPostType(['项目', 'Flutter'], 'Henrycat'), '个人项目')
})

test('inferPostType: 标题含 项目 也识别', () => {
  assert.equal(inferPostType([], '我的项目历程'), '个人项目')
})

test('inferPostType: 资料整理 关键词', () => {
  assert.equal(inferPostType(['真题'], '专插本'), '资料整理')
  assert.equal(inferPostType([], '考点汇总'), '资料整理')
  assert.equal(inferPostType([], '考试技巧'), '资料整理')
})

test('inferPostType: 教程 关键词', () => {
  assert.equal(inferPostType([], 'Git 入门指南'), '教程')
  assert.equal(inferPostType(['学习'], 'C++ 技巧'), '教程')
})

test('inferPostType: 随笔 关键词', () => {
  assert.equal(inferPostType(['生活'], '日常随笔'), '随笔')
  assert.equal(inferPostType([], '生活日常'), '随笔')
})

test('inferPostType: 无匹配时回退 学习笔记', () => {
  assert.equal(inferPostType(['数学'], '矩阵运算'), '学习笔记')
  assert.equal(inferPostType([], ''), '学习笔记')
})

test('inferPostType: 默认参数安全', () => {
  // 不传参数也应返回默认分类，不抛错。
  assert.equal(inferPostType(), '学习笔记')
})

test('toPlainText: 去除围栏代码块内容', () => {
  const md = '前文\n```js\nconst x = 1\n```\n后文'
  const out = toPlainText(md)
  assert.equal(out, '前文 后文')
  assert.ok(!out.includes('const'))
})

test('toPlainText: 行内代码保留内容去反引号', () => {
  assert.equal(toPlainText('用 `npm run` 构建'), '用 npm run 构建')
})

test('toPlainText: 图片保留 alt 文本', () => {
  assert.equal(toPlainText('![描述](/x.png)'), '描述')
  assert.equal(toPlainText('![](/x.png)'), '')
})

test('toPlainText: 链接保留文本去地址', () => {
  assert.equal(toPlainText('[点击](https://a.com)'), '点击')
})

test('toPlainText: 去除 HTML 标签', () => {
  assert.equal(toPlainText('a <strong>b</strong> c'), 'a b c')
})

test('toPlainText: 去除 Markdown 标记符号', () => {
  assert.equal(toPlainText('## 标题\n- 项'), '标题 项')
})

test('toPlainText: 空串', () => {
  assert.equal(toPlainText(''), '')
})

test('toPlainText: 非字符串被强制转为字符串', () => {
  // String(markdown) 会把 null 变成 'null'，这里仅断言不抛错且返回字符串。
  assert.equal(typeof toPlainText(123), 'string')
})

test('estimateReadingTime: 纯 CJK 按每 300 字一分钟', () => {
  const cjk = '字'.repeat(300)
  assert.equal(estimateReadingTime(cjk), 1)
  assert.equal(estimateReadingTime('字'.repeat(301)), 2)
})

test('estimateReadingTime: 纯英文按每 200 词一分钟', () => {
  const en = 'word '.repeat(200).trim()
  assert.equal(estimateReadingTime(en), 1)
  assert.equal(estimateReadingTime('word '.repeat(201).trim()), 2)
})

test('estimateReadingTime: 至少 1 分钟', () => {
  assert.equal(estimateReadingTime(''), 1)
  assert.equal(estimateReadingTime('   '), 1)
})

test('estimateReadingTime: 围栏代码块不计入', () => {
  const withCode = '正文\n```js\n' + 'x'.repeat(1000) + '\n```\n结尾'
  // 代码块被剥离，只剩 "正文 结尾" 4 个 CJK → 1 分钟。
  assert.equal(estimateReadingTime(withCode), 1)
})

test('estimateReadingTime: frontmatter 视作普通文本', () => {
  // post-utils 不解析 frontmatter，原样传入时 --- 与字段名会被当作文本。
  // 这里只断言返回值为正整数，不抛错。
  const fm = '---\ntitle: 测试\ndate: 2026-01-01\n---\n正文'
  const t = estimateReadingTime(fm)
  assert.ok(Number.isInteger(t) && t >= 1)
})

test('estimateReadingTime: CJK 与英文混合累加', () => {
  const mixed = '字'.repeat(300) + ' ' + 'word '.repeat(200).trim()
  // 300/300 + 200/200 = 2
  assert.equal(estimateReadingTime(mixed), 2)
})
