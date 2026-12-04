/**
 * scripts/check-build.mjs 子进程测试。
 *
 * 脚本支持 CHECK_BUILD_DIST 指向任意产物目录，因此失败用例全部在临时目录里
 * 构造，绝不会搬动真实的 .vitepress/dist（Windows 上目录 rename 可能返回
 * EPERM，早期版本曾因此清空真实产物）。
 *
 * 覆盖：
 *   - 真实 dist 通过校验（退出码 0）
 *   - dist 缺失时失败（退出码 1）
 *   - 搜索索引 documentCount:0 时失败
 *   - 缺少 @localSearchIndex* chunk 时失败
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { repoRoot } from './helpers.mjs'

const distDir = path.join(repoRoot, '.vitepress', 'dist')

/** 运行 check-build 并返回 { status, stdout, stderr }；target 为空时校验真实产物。 */
function runCheckBuild(target) {
  return spawnSync(process.execPath, ['scripts/check-build.mjs'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 60000,
    env: target ? { ...process.env, CHECK_BUILD_DIST: target } : process.env,
  })
}

/** 创建一个临时产物目录，测试结束后自动清理。 */
function makeTempDist(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-check-build-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

/** 构造一份最小但结构完整的 dist（满足必需文件检查）。 */
function writeMinimalDist(dir) {
  fs.mkdirSync(dir, { recursive: true })
  for (const f of ['index.html', 'CNAME', 'robots.txt', 'sitemap.xml', 'feed.xml']) {
    fs.writeFileSync(path.join(dir, f), 'placeholder\n')
  }
}

test('check-build: 真实 dist 通过校验（退出码 0）', () => {
  if (!fs.existsSync(distDir)) {
    // CI 上可能尚未构建；跳过而非失败。
    test.skip()
    return
  }
  const result = runCheckBuild()
  assert.equal(result.status, 0, `真实 dist 应通过校验\nstdout: ${result.stdout}\nstderr: ${result.stderr}`)
  assert.ok(/passed/i.test(result.stdout), `stdout 应含 passed: ${result.stdout}`)
})

test('check-build: dist 缺失时退出码 1', (t) => {
  const dir = path.join(makeTempDist(t), 'absent')
  const result = runCheckBuild(dir)
  assert.equal(result.status, 1, 'dist 缺失应失败')
  assert.ok(/missing.*dist|failed/i.test(result.stderr + result.stdout), '应报告 dist 缺失')
})

test('check-build: 搜索索引 documentCount:0 时失败', (t) => {
  const dir = makeTempDist(t)
  writeMinimalDist(dir)
  const chunksDir = path.join(dir, 'assets', 'chunks')
  fs.mkdirSync(chunksDir, { recursive: true })
  // 写入一个体积足够大但 documentCount 为 0 的搜索索引。
  const padding = 'x'.repeat(60 * 1024)
  fs.writeFileSync(
    path.join(chunksDir, '@localSearchIndexroot.test.js'),
    `{"documentCount":0,"data":"${padding}"}`,
  )
  const result = runCheckBuild(dir)
  assert.equal(result.status, 1, 'documentCount:0 应失败')
  assert.ok(/documentCount|failed/i.test(result.stderr + result.stdout), '应报告 documentCount 问题')
})

test('check-build: 缺少 @localSearchIndex* chunk 时失败', (t) => {
  const dir = makeTempDist(t)
  writeMinimalDist(dir)
  // 不写任何搜索索引 chunk。
  const result = runCheckBuild(dir)
  assert.equal(result.status, 1, '缺少搜索索引 chunk 应失败')
  assert.ok(/localSearchIndex|failed/i.test(result.stderr + result.stdout), '应报告缺失 chunk')
})
