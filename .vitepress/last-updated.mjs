/**
 * 读取文件在 Git 中的最后一次提交时间。
 *
 * 之前页面上的“更新于”直接复用发布日期，看起来永远是同一天；
 * 这里改用真实的提交时间，没有 Git 环境（例如下载的压缩包）时返回 null，
 * 由调用方决定不显示该字段。
 *
 * Windows 上 `git log` 每次启动都比较慢，因此把解析结果按 HEAD 提交与
 * 工作区状态指纹缓存到 .vitepress/cache 下；源码与缓存同时不变时直接复用，
 * 开发服务器重启 / 构建前置步骤就不需要再跑一次全量 git log。
 * 未跟踪或有本地修改的文件依旧返回 null，由调用方回退到发布日期。
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const CACHE_FILE = path.join(process.cwd(), '.vitepress', 'cache', 'git-last-updated.json')
const MAX_LOG_BUFFER = 32 * 1024 * 1024

let fileDatesCache = null

function git(args) {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: MAX_LOG_BUFFER,
  })
}

/**
 * 用 HEAD、工作区改动与未跟踪文件列表组成指纹：
 * 任意一处变化都会让缓存失效，避免展示过期的“更新于”。
 */
function currentFingerprint() {
  const head = git(['rev-parse', 'HEAD']).trim()
  const dirty = git(['status', '--porcelain=v1', '--untracked-files=all'])
  return { head, dirty }
}

function readCachedMap(fingerprint) {
  try {
    const cached = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'))
    if (cached?.fingerprint?.head !== fingerprint.head) return null
    if (cached?.fingerprint?.dirty !== fingerprint.dirty) return null
    if (!cached.entries || typeof cached.entries !== 'object') return null
    return new Map(Object.entries(cached.entries))
  } catch {
    return null
  }
}

function writeCachedMap(fingerprint, map) {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true })
    fs.writeFileSync(CACHE_FILE, JSON.stringify({ fingerprint, entries: Object.fromEntries(map) }))
  } catch {
    // 缓存写不进去只影响下次启动速度，不影响正确性
  }
}

function computeGitFileDates() {
  const map = new Map()
  // 用 --name-status 而非 --name-only：删除（D）状态的文件不应占用路径，
  // 否则删除后新建同名文件时，旧删除提交会先 set，新提交因 !map.has 被跳过，
  // 拿到的是删除时间而非真实最后修改时间。git log 由新到旧输出，
  // 第一次 set 即为该路径的最新提交时间，后续更旧的提交无需覆盖。
  const output = git(['log', '--format=__COMMIT__%cI', '--name-status'])
  let currentDate = null
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    if (line.startsWith('__COMMIT__')) {
      currentDate = line.slice('__COMMIT__'.length)
      continue
    }
    if (!currentDate) continue
    // 形如 "M\tpath" / "A\tpath" / "D\tpath" / "R100\told\tnew" / "C100\told\tnew"
    const [status, ...rest] = line.split('\t')
    if (!status || !rest[0]) continue
    if (status.startsWith('D')) continue
    // 重命名/复制记录的是新路径，旧路径不应再关联该提交时间。
    const target = /^[RC]/.test(status) ? (rest[1] || rest[0]) : rest[0]
    if (target && !map.has(target)) map.set(target, currentDate)
  }
  return map
}

function loadGitFileDates() {
  if (fileDatesCache) return fileDatesCache
  try {
    const fingerprint = currentFingerprint()
    const cached = readCachedMap(fingerprint)
    if (cached) {
      fileDatesCache = cached
    } else {
      fileDatesCache = computeGitFileDates()
      writeCachedMap(fingerprint, fileDatesCache)
    }
  } catch {
    // 非 Git 环境（如源码压缩包）保持空映射
    fileDatesCache = new Map()
  }
  return fileDatesCache
}

export function gitLastUpdated(relativePath) {
  if (!relativePath) return null
  const normalized = String(relativePath).replaceAll('\\', '/').replace(/^\.\//, '')
  return loadGitFileDates().get(normalized) ?? null
}
