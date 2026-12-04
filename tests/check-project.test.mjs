/**
 * scripts/check-project.mjs 子进程测试。
 *
 * 在仓库根以 spawnSync 运行，断言退出码 0 且 stdout 含 "passed"。
 * 这是真实仓库的端到端校验，不 mock 任何文件。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

import { repoRoot } from './helpers.mjs'

test('check-project: 对真实仓库退出码 0 且输出 passed', () => {
  const result = spawnSync(process.execPath, ['scripts/check-project.mjs'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 60000,
  })
  assert.equal(result.status, 0, `退出码应为 0\nstderr: ${result.stderr}`)
  assert.ok(/passed/i.test(result.stdout), `stdout 应含 passed: ${result.stdout}`)
})
