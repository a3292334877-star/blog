/**
 * 测试共享辅助：定位仓库根目录，跨平台构造路径。
 *
 * tests/ 目录位于仓库根下，因此根目录是本文件的上两级。
 */
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = fileURLToPath(import.meta.url)
export const repoRoot = path.resolve(here, '..', '..')

/** 仓库内文件的绝对路径。 */
export function repoPath(...segments) {
  return path.join(repoRoot, ...segments)
}
