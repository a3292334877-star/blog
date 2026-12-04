/**
 * last-updated.mjs 测试。
 *
 * 该模块只导出 gitLastUpdated(relativePath)；内部缓存/指纹函数未导出，
 * 因此这里测试导出 API 的可观察契约：
 *   - 空输入返回 null
 *   - 仓库内真实文件返回 null（未跟踪/有本地修改）或 ISO 日期字符串
 *   - 在非 Git 临时目录下优雅降级为 null
 *   - 缓存文件损坏时不抛错（优雅降级）
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

import { gitLastUpdated } from '../.vitepress/last-updated.mjs'
import { repoRoot } from './helpers.mjs'

test('gitLastUpdated: 空输入返回 null', () => {
  assert.equal(gitLastUpdated(''), null)
  assert.equal(gitLastUpdated(undefined), null)
  assert.equal(gitLastUpdated(null), null)
})

test('gitLastUpdated: 仓库内文件返回 null 或 ISO 日期字符串', () => {
  const prev = process.cwd()
  process.chdir(repoRoot)
  try {
    const result = gitLastUpdated('posts/hello-world.md')
    if (result !== null) {
      // 应为可解析的 ISO 时间。
      const d = new Date(result)
      assert.ok(!Number.isNaN(d.valueOf()), `应为合法日期: ${result}`)
    }
  } finally {
    process.chdir(prev)
  }
})

test('gitLastUpdated: 反斜杠路径被归一化为正斜杠', () => {
  const prev = process.cwd()
  process.chdir(repoRoot)
  try {
    const a = gitLastUpdated('posts/hello-world.md')
    const b = gitLastUpdated('posts\\hello-world.md')
    assert.equal(a, b, '正反斜杠应得到同一结果')
  } finally {
    process.chdir(prev)
  }
})

test('gitLastUpdated: 非 Git 目录优雅降级为 null', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'last-updated-nogit-'))
  const prev = process.cwd()
  process.chdir(tmp)
  try {
    // 模块级 cache 变量在进程内已可能被填充，但切换到无 .git 的目录后，
    // git 命令会失败并被 catch，返回 null。
    assert.equal(gitLastUpdated('any/file.md'), null)
  } finally {
    process.chdir(prev)
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('gitLastUpdated: 缓存文件损坏时不抛错', () => {
  const cacheDir = path.join(repoRoot, '.vitepress', 'cache')
  const cacheFile = path.join(cacheDir, 'git-last-updated.json')
  const prev = process.cwd()
  process.chdir(repoRoot)
  const hadCache = fs.existsSync(cacheFile)
  const backup = hadCache ? fs.readFileSync(cacheFile, 'utf8') : null
  try {
    fs.mkdirSync(cacheDir, { recursive: true })
    fs.writeFileSync(cacheFile, '{ not valid json')
    // 应优雅降级，不抛异常。
    const result = gitLastUpdated('posts/hello-world.md')
    assert.ok(result === null || typeof result === 'string')
  } finally {
    process.chdir(prev)
    if (hadCache) fs.writeFileSync(cacheFile, backup)
    else if (fs.existsSync(cacheFile)) fs.rmSync(cacheFile, { force: true })
  }
})
