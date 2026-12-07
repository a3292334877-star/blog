/**
 * 主题化 SVG 封面生成器 v3
 * 为每篇文章生成独一无二、信息丰富的 SVG 封面
 *
 * 设计语言：
 * - 左下：标题 + 副标题 + 分隔线
 * - 右上：主题装饰图形（非 emoji，用 SVG 路径绘制）
 * - 背景：双色对角渐变 + 噪点 + 装饰圆斑 + 点阵
 *
 * 用法：node scripts/generate-covers.mjs
 * 已接入 package.json 的 dev / build 钩子
 */
import { mkdirSync, existsSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs'
import matter from 'gray-matter'
import path from 'node:path'

const OUT_DIR = path.join(process.cwd(), 'public/covers')

/**
 * 封面配置：每篇一个独立主题
 * gradient: [主色, 副色]
 * decor:    装饰图形绘制函数，返回 SVG 内容字符串
 */
const COVERS = [
  {
    slug: 'hello-world',
    title: '你好，世界',
    subtitle: '博客开篇 · 生活',
    gradient: ['#ffb7c5', '#ffe4b5'],
    decor: decorSakuraEarth,
  },
  {
    slug: 'markdown-guide',
    title: 'Markdown 写作指南',
    subtitle: '教程 · 写作',
    gradient: ['#74c7ec', '#5b8def'],
    decor: decorMarkdown,
  },
  {
    slug: 'linux-tips',
    title: 'Linux 常用操作技巧',
    subtitle: '教程 · Linux',
    gradient: ['#2d3436', '#535c68'],
    decor: decorTerminal,
  },
  {
    slug: 'git-tips',
    title: 'Git 入门与实用技巧',
    subtitle: '教程 · Git',
    gradient: ['#f39c12', '#e74c3c'],
    decor: decorGit,
  },
  {
    slug: 'hashmap-in-cpp',
    title: 'C++ 哈希 Map 应用与竞赛技巧',
    subtitle: '教程 · C++ · 算法',
    gradient: ['#6c5ce7', '#341f97'],
    decor: decorHashmap,
  },
  {
    slug: 'bigint-in-cpp',
    title: 'C++ 高精度算法详解与竞赛模板',
    subtitle: '教程 · C++ · 算法',
    gradient: ['#f9ca24', '#f0932b'],
    decor: decorBigint,
  },
  {
    slug: 'data-structure-basics',
    title: '数据结构基础：从数组到并查集',
    subtitle: '教程 · C++ · 数据结构',
    gradient: ['#00b894', '#00cec9'],
    decor: decorTree,
  },
  {
    slug: 'matrix-basics',
    title: '矩阵入门：从高斯消元到特征值',
    subtitle: '教程 · 线性代数',
    gradient: ['#5f27cd', '#341f97'],
    decor: decorMatrix,
  },
  {
    slug: '2024-zhuanchaben-c-programming',
    title: '专插本《计算机基础与程序设计》真题',
    subtitle: '专插本 · C语言 · 真题',
    gradient: ['#0984e3', '#5f27cd'],
    decor: decorCodeWindow,
  },
  {
    slug: '2024-zhuanchaben-math',
    title: '专插本《高等数学》真题回忆版+详解',
    subtitle: '专插本 · 高等数学 · 真题',
    gradient: ['#2d3436', '#636e72'],
    decor: decorIntegral,
  },
  {
    slug: 'java-tutorial',
    title: 'Java 零基础入门教程',
    subtitle: '教程 · Java · 入门',
    gradient: ['#e17055', '#fdcb6e'],
    decor: decorCoffee,
  },
  {
    slug: 'ruankao-intermediate-guide',
    title: '软考中级（软件设计师）通关指南',
    subtitle: '软考 · 软件设计师 · 备考',
    gradient: ['#1d4ed8', '#0f172a'],
    decor: decorCodeWindow,
  },
  {
    slug: 'cpp-tutorial',
    title: 'C++ 从零到进阶',
    subtitle: '教程 · C++ · 编程',
    gradient: ['#0e7490', '#1e1b4b'],
    decor: decorCpp,
  },
  {
    slug: '2026-zhuanchaben-c-programming',
    title: '2026 专插本《计算机基础与程序设计》真题',
    subtitle: '专插本 · C语言 · 2026',
    gradient: ['#0284c7', '#1e3a8a'],
    decor: decorCodeWindow,
  },
  {
    slug: '2026-zhuanchaben-math',
    title: '2026 专插本《高等数学》真题详解',
    subtitle: '专插本 · 高等数学 · 2026',
    gradient: ['#334155', '#0f172a'],
    decor: decorIntegral,
  },
  {
    slug: 'calculus-basics',
    title: '微积分基础核心讲义',
    subtitle: '高等数学 · 微积分 · 教程',
    gradient: ['#be185d', '#4c1d95'],
    decor: decorIntegral,
  },
  {
    slug: 'differential-equations-basics',
    title: '常微分方程入门与题型拆解',
    subtitle: '高等数学 · 微分方程 · 教程',
    gradient: ['#0f766e', '#1e293b'],
    decor: decorOdeCurves,
  },
  {
    slug: 'japan-master-application',
    title: '日本修士留学申请全流程指南',
    subtitle: '日本留学 · 修士申请 · 经验',
    gradient: ['#e11d48', '#881337'],
    decor: decorToriiCampus,
  },
  {
    slug: 'systematic-japanese-learning-guide',
    title: '从零开始学日语：系统学习手册',
    subtitle: '日语 · 自学 · JLPT',
    gradient: ['#db2777', '#6b21a8'],
    decor: decorJapanese,
  },
  {
    slug: 'japanese-grammar-watershed',
    title: '从中级直达 N1 的日语核心壁垒',
    subtitle: '日语 · 语法 · N1',
    gradient: ['#9d174d', '#3b0764'],
    decor: decorJapanese,
  },
  {
    slug: 'cet6-practical-guide',
    title: '英语六级（CET-6）高分实战指南',
    subtitle: '英语 · 六级 · 考试技巧',
    gradient: ['#b45309', '#451a03'],
    decor: decorEnglishCet,
  },
  {
    slug: 'app-ideas-worth-building',
    title: '独立开发者该做什么产品',
    subtitle: '独立开发 · 产品设计 · 方法论',
    gradient: ['#0f766e', '#1e1b4b'],
    decor: decorIndieProduct,
  },
  {
    slug: 'dynamic-programming-guide',
    title: '动态规划（DP）从入门到竞赛实战',
    subtitle: 'C++ · 算法 · 动态规划',
    gradient: ['#4338ca', '#1e1b4b'],
    decor: decorDpGrid,
  },
  {
    slug: 'probability-statistics-basics',
    title: '概率论与数理统计核心讲义',
    subtitle: '高等数学 · 概率统计 · 日本留学',
    gradient: ['#0369a1', '#172554'],
    decor: decorBellCurve,
  },
  {
    slug: 'kyoto-animation-and-girls-band-gravity',
    title: '在日常微光与重力青春之间',
    subtitle: 'ACGN · 京都动画 · 随笔',
    gradient: ['#be185d', '#31102f'],
    decor: decorSakuraMusic,
  },
]

const AUTO_PALETTES = [
  ['#e85d75', '#713b77'],
  ['#2563eb', '#312e81'],
  ['#0891b2', '#164e63'],
  ['#059669', '#14532d'],
  ['#d97706', '#7c2d12'],
  ['#7c3aed', '#3b0764'],
  ['#db2777', '#831843'],
  ['#475569', '#0f172a'],
]

function stableIndex(value, length) {
  let hash = 2166136261
  for (const char of value) {
    hash ^= char.codePointAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % length
}

function inferDecor(title, tags) {
  const key = `${title} ${tags.join(' ')}`.toLowerCase()
  const rules = [
    [/markdown|写作/, decorMarkdown],
    [/linux|终端|shell/, decorTerminal],
    [/git|版本控制/, decorGit],
    [/hash|map|哈希/, decorHashmap],
    [/高精度|bigint/, decorBigint],
    [/数据结构|并查集|树/, decorTree],
    [/矩阵|线性代数/, decorMatrix],
    [/概率|统计|贝叶斯|似然/, decorBellCurve],
    [/动态规划|\bdp\b|背包/, decorDpGrid],
    [/微分方程|ode/, decorOdeCurves],
    [/高数|数学|微积分/, decorIntegral],
    [/京阿尼|京都动画|乐队|acgn|动画|追番/, decorSakuraMusic],
    [/留学|修士|日本申请/, decorToriiCampus],
    [/日语|假名|jlpt|n1|n2/, decorJapanese],
    [/英语|六级|四级|cet/, decorEnglishCet],
    [/独立开发|产品|mvp|saas|变现/, decorIndieProduct],
    [/java/, decorCoffee],
    [/c\+\+/, decorCpp],
    [/c语言|编程|代码|算法/, decorCodeWindow],
  ]
  return rules.find(([pattern]) => pattern.test(key))?.[1] ?? decorSakuraEarth
}

function loadCoverConfigs() {
  const postDir = path.join(process.cwd(), 'posts')
  const overrides = new Map(COVERS.map((cover) => [cover.slug, cover]))
  const posts = readdirSync(postDir)
    .filter((file) => file.endsWith('.md') && file !== 'index.md')
    .map((file) => {
      const fullPath = path.join(postDir, file)
      const { data } = matter(readFileSync(fullPath, 'utf8'))
      if (!data.title) return null
      if (data.cover === false) return null

      const slug = file.replace(/\.md$/, '')
      const generatedCover = `/covers/${slug}.svg`
      const customCover = data.cover ? String(data.cover) : ''
      if (customCover && customCover !== generatedCover) return null

      const override = overrides.get(slug)
      const tags = Array.isArray(data.tags) ? data.tags.map(String) : []
      return {
        slug,
        title: String(data.title),
        subtitle: tags.slice(0, 3).join(' · ') || override?.subtitle || '学习笔记',
        gradient: override?.gradient ?? AUTO_PALETTES[stableIndex(slug, AUTO_PALETTES.length)],
        decor: override?.decor ?? inferDecor(String(data.title), tags),
        date: Number(new Date(data.date)) || statSync(fullPath).mtimeMs,
        sourceMtime: statSync(fullPath).mtimeMs,
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.date - b.date)

  return posts.map((post, index) => ({
    ...post,
    issue: String(index + 1).padStart(2, '0'),
  }))
}

// ============================================================
// 装饰图形：每个函数返回 SVG 内容字符串，画在右上角 ~440x300 区域
// 中心点参考：(940, 220)
// ============================================================

/** 樱花 + 地球：你好世界 */
function decorSakuraEarth() {
  return `
  <!-- 地球：蓝绿圆 -->
  <circle cx="940" cy="220" r="95" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
  <!-- 经纬线 -->
  <ellipse cx="940" cy="220" rx="95" ry="38" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
  <ellipse cx="940" cy="220" rx="95" ry="70" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
  <line x1="845" y1="220" x2="1035" y2="220" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
  <line x1="940" y1="125" x2="940" y2="315" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
  <!-- 简化大陆 -->
  <path d="M 905 190 Q 925 175 950 185 Q 970 195 965 215 Q 945 225 920 220 Z" fill="rgba(255,255,255,0.35)"/>
  <path d="M 960 235 Q 985 240 990 260 Q 980 275 965 265 Z" fill="rgba(255,255,255,0.30)"/>
  <!-- 樱花花瓣环绕 -->
  ${sakuraPetal(820, 130, 26, -20)}
  ${sakuraPetal(1050, 160, 22, 35)}
  ${sakuraPetal(840, 320, 20, 60)}
  ${sakuraPetal(1060, 310, 24, -10)}
  `
}

/** Markdown 符号矩阵 */
function decorMarkdown() {
  const symbols = [
    { x: 870, y: 140, t: '#', s: 64 },
    { x: 960, y: 130, t: '*', s: 56 },
    { x: 1040, y: 150, t: '>', s: 52 },
    { x: 880, y: 230, t: '-', s: 60 },
    { x: 975, y: 220, t: '`', s: 54 },
    { x: 1050, y: 235, t: '[ ]', s: 36 },
    { x: 890, y: 320, t: '**', s: 48 },
    { x: 980, y: 310, t: '==', s: 44 },
  ]
  return symbols.map((s, i) =>
    `<text x="${s.x}" y="${s.y}" font-size="${s.s}" font-weight="700" fill="rgba(255,255,255,${0.18 + (i % 3) * 0.08})" font-family="'Fira Code',monospace">${s.t}</text>`
  ).join('\n  ')
}

/** 终端窗口 */
function decorTerminal() {
  return `
  <g transform="translate(810 110)">
    <rect width="260" height="200" rx="10" fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
    <!-- 顶栏三个圆点 -->
    <circle cx="22" cy="22" r="7" fill="#ff5f56"/>
    <circle cx="44" cy="22" r="7" fill="#ffbd2e"/>
    <circle cx="66" cy="22" r="7" fill="#27c93f"/>
    <!-- 提示符 + 命令 -->
    <text x="20" y="70" font-size="18" fill="#27c93f" font-family="'Fira Code',monospace">$</text>
    <text x="42" y="70" font-size="18" fill="rgba(255,255,255,0.9)" font-family="'Fira Code',monospace">ls -la</text>
    <text x="20" y="100" font-size="15" fill="rgba(255,255,255,0.65)" font-family="'Fira Code',monospace">drwxr-xr-x  home/</text>
    <text x="20" y="125" font-size="15" fill="rgba(255,255,255,0.65)" font-family="'Fira Code',monospace">-rw-r--r--  .bashrc</text>
    <text x="20" y="150" font-size="15" fill="rgba(255,255,255,0.65)" font-family="'Fira Code',monospace">-rwxr-xr-x  script.sh</text>
    <text x="20" y="180" font-size="18" fill="#27c93f" font-family="'Fira Code',monospace">$</text>
    <rect x="42" y="166" width="10" height="18" fill="rgba(255,255,255,0.8)"/>
  </g>
  `
}

/** Git 分支合并图 */
function decorGit() {
  return `
  <g stroke="rgba(255,255,255,0.85)" stroke-width="3.5" fill="none" stroke-linecap="round">
    <!-- main 分支 -->
    <line x1="840" y1="180" x2="1040" y2="180"/>
    <!-- feature 分支：从 main 分出再合回 -->
    <path d="M 900 180 Q 920 200 920 250 Q 920 290 940 290 Q 960 290 970 240 Q 975 210 990 190 Q 1000 182 1010 180"/>
  </g>
  <!-- 节点圆点 -->
  <g>
    <circle cx="840" cy="180" r="9" fill="#fff"/>
    <circle cx="900" cy="180" r="9" fill="#fff"/>
    <circle cx="970" cy="180" r="9" fill="#fff"/>
    <circle cx="1040" cy="180" r="9" fill="#fff"/>
    <circle cx="920" cy="250" r="9" fill="#ffd700"/>
    <circle cx="960" cy="290" r="9" fill="#ffd700"/>
  </g>
  <!-- 分支标签 -->
  <text x="920" y="330" font-size="20" fill="rgba(255,255,255,0.9)" font-family="'Fira Code',monospace" text-anchor="middle">feature</text>
  <text x="940" y="155" font-size="18" fill="rgba(255,255,255,0.85)" font-family="'Fira Code',monospace" text-anchor="middle">main</text>
  <!-- merge 标记 -->
  <text x="985" y="170" font-size="14" fill="#ffd700" font-family="'Fira Code',monospace" text-anchor="middle">merge</text>
  `
}

/** 哈希表：桶 + 链表 */
function decorHashmap() {
  // 5 个桶，部分有链表
  const buckets = [0, 1, 2, 3, 4].map((i) => {
    const y = 130 + i * 42
    return `<rect x="830" y="${y}" width="70" height="32" rx="4" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.55)" stroke-width="1.5"/>
            <text x="865" y="${y + 22}" font-size="16" fill="rgba(255,255,255,0.9)" font-family="'Fira Code',monospace" text-anchor="middle">${i}</text>`
  }).join('\n  ')
  // 链表：桶 1、3 挂节点
  const chain1 = `
    <line x1="900" y1="172" x2="940" y2="172" stroke="rgba(255,255,255,0.55)" stroke-width="1.5"/>
    <rect x="940" y="156" width="56" height="32" rx="4" fill="rgba(255,255,255,0.25)" stroke="rgba(255,255,255,0.7)" stroke-width="1.5"/>
    <text x="968" y="178" font-size="15" fill="#fff" font-family="'Fira Code',monospace" text-anchor="middle">v1</text>
    <line x1="996" y1="172" x2="1030" y2="172" stroke="rgba(255,255,255,0.55)" stroke-width="1.5"/>
    <rect x="1030" y="156" width="50" height="32" rx="4" fill="rgba(255,255,255,0.25)" stroke="rgba(255,255,255,0.7)" stroke-width="1.5"/>
    <text x="1055" y="178" font-size="15" fill="#fff" font-family="'Fira Code',monospace" text-anchor="middle">v2</text>`
  const chain3 = `
    <line x1="900" y1="256" x2="945" y2="256" stroke="rgba(255,255,255,0.55)" stroke-width="1.5"/>
    <rect x="945" y="240" width="56" height="32" rx="4" fill="rgba(255,255,255,0.25)" stroke="rgba(255,255,255,0.7)" stroke-width="1.5"/>
    <text x="973" y="262" font-size="15" fill="#fff" font-family="'Fira Code',monospace" text-anchor="middle">v3</text>`
  return `
  <text x="920" y="105" font-size="20" fill="rgba(255,255,255,0.7)" font-family="'Fira Code',monospace" text-anchor="middle">hash(key) % N</text>
  ${buckets}
  ${chain1}
  ${chain3}
  `
}

/** 高精度竖式：大数字相加 */
function decorBigint() {
  return `
  <g font-family="'Fira Code',monospace" fill="rgba(255,255,255,0.92)" text-anchor="end">
    <text x="1080" y="170" font-size="42" font-weight="700">9999999999</text>
    <text x="1080" y="220" font-size="42" font-weight="700">+ 8888888888</text>
    <line x1="830" y1="235" x2="1080" y2="235" stroke="rgba(255,255,255,0.7)" stroke-width="2"/>
    <text x="1080" y="285" font-size="42" font-weight="700" fill="#fff">18888888887</text>
  </g>
  <!-- 进位小字标注 -->
  <text x="930" y="155" font-size="14" fill="#fff" font-family="'Fira Code',monospace" opacity="0.7">↑进位</text>
  <text x="850" y="335" font-size="16" fill="rgba(255,255,255,0.65)" font-family="'Fira Code',monospace">逐位相加 · 处理进位</text>
  `
}

/** 树 + 并查集 */
function decorTree() {
  return `
  <g stroke="rgba(255,255,255,0.8)" stroke-width="2.5" fill="none" stroke-linecap="round">
    <!-- 树枝 -->
    <line x1="940" y1="150" x2="870" y2="220"/>
    <line x1="940" y1="150" x2="1010" y2="220"/>
    <line x1="870" y1="220" x2="830" y2="290"/>
    <line x1="870" y1="220" x2="910" y2="290"/>
    <line x1="1010" y1="220" x2="980" y2="290"/>
    <line x1="1010" y1="220" x2="1050" y2="290"/>
  </g>
  <!-- 节点 -->
  <g>
    <circle cx="940" cy="150" r="18" fill="rgba(255,255,255,0.9)"/>
    <circle cx="870" cy="220" r="16" fill="rgba(255,255,255,0.75)"/>
    <circle cx="1010" cy="220" r="16" fill="rgba(255,255,255,0.75)"/>
    <circle cx="830" cy="290" r="14" fill="rgba(255,255,255,0.6)"/>
    <circle cx="910" cy="290" r="14" fill="rgba(255,255,255,0.6)"/>
    <circle cx="980" cy="290" r="14" fill="rgba(255,255,255,0.6)"/>
    <circle cx="1050" cy="290" r="14" fill="rgba(255,255,255,0.6)"/>
  </g>
  <!-- 节点数值 -->
  <g font-family="'Fira Code',monospace" font-size="14" fill="#2d3436" text-anchor="middle" font-weight="700">
    <text x="940" y="155">1</text>
    <text x="870" y="225">2</text>
    <text x="1010" y="225">3</text>
    <text x="830" y="295">4</text>
    <text x="910" y="295">5</text>
    <text x="980" y="295">6</text>
    <text x="1050" y="295">7</text>
  </g>
  `
}

/** 矩阵网格 + 变换 */
function decorMatrix() {
  // 3x3 网格
  const cells = []
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const x = 870 + j * 60
      const y = 130 + i * 60
      const opacity = 0.18 + ((i + j) % 2) * 0.15
      cells.push(`<rect x="${x}" y="${y}" width="56" height="56" rx="4" fill="rgba(255,255,255,${opacity})" stroke="rgba(255,255,255,0.5)" stroke-width="1.5"/>`)
      // 填入简化数值
      const val = (i * 3 + j + 1).toString()
      cells.push(`<text x="${x + 28}" y="${y + 36}" font-size="20" fill="#fff" font-family="'Fira Code',monospace" text-anchor="middle" font-weight="700">${val}</text>`)
    }
  }
  return `
  <!-- 方括号 -->
  <path d="M 855 120 L 845 120 L 845 320 L 855 320" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="3" stroke-linecap="round"/>
  <path d="M 1065 120 L 1075 120 L 1075 320 L 1065 320" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="3" stroke-linecap="round"/>
  ${cells.join('\n  ')}
  <!-- 特征值标注 -->
  <text x="960" y="355" font-size="16" fill="rgba(255,255,255,0.7)" font-family="'Fira Code',monospace" text-anchor="middle">λ₁ · λ₂ · λ₃</text>
  `
}

/** 代码窗口 */
function decorCodeWindow() {
  return `
  <g transform="translate(810 110)">
    <rect width="270" height="210" rx="10" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
    <!-- 顶栏 -->
    <rect width="270" height="36" rx="10" fill="rgba(255,255,255,0.1)"/>
    <rect y="26" width="270" height="10" fill="rgba(255,255,255,0.1)"/>
    <circle cx="22" cy="18" r="6" fill="#ff5f56"/>
    <circle cx="42" cy="18" r="6" fill="#ffbd2e"/>
    <circle cx="62" cy="18" r="6" fill="#27c93f"/>
    <text x="135" y="23" font-size="13" fill="rgba(255,255,255,0.6)" font-family="'Fira Code',monospace" text-anchor="middle">exam_2024.c</text>
    <!-- 代码行 -->
    <text x="20" y="68" font-size="14" fill="#7fcdff" font-family="'Fira Code',monospace">int</text>
    <text x="50" y="68" font-size="14" fill="#fff" font-family="'Fira Code',monospace">main() {</text>
    <text x="35" y="92" font-size="14" fill="#7fcdff" font-family="'Fira Code',monospace">int</text>
    <text x="65" y="92" font-size="14" fill="#fff" font-family="'Fira Code',monospace">n, sum = 0;</text>
    <text x="35" y="116" font-size="14" fill="#c792ea" font-family="'Fira Code',monospace">scanf</text>
    <text x="88" y="116" font-size="14" fill="#fff" font-family="'Fira Code',monospace">("%d", &amp;n);</text>
    <text x="35" y="140" font-size="14" fill="#c792ea" font-family="'Fira Code',monospace">for</text>
    <text x="68" y="140" font-size="14" fill="#fff" font-family="'Fira Code',monospace">(i=0; i&lt;n; i++)</text>
    <text x="50" y="164" font-size="14" fill="#fff" font-family="'Fira Code',monospace">sum += i;</text>
    <text x="35" y="188" font-size="14" fill="#c792ea" font-family="'Fira Code',monospace">printf</text>
    <text x="90" y="188" font-size="14" fill="#fff" font-family="'Fira Code',monospace">("%d", sum);</text>
    <text x="20" y="208" font-size="14" fill="#fff" font-family="'Fira Code',monospace">}</text>
  </g>
  `
}

/** 积分符号 + 曲线 */
function decorIntegral() {
  return `
  <!-- 大积分号 -->
  <text x="900" y="280" font-size="200" fill="rgba(255,255,255,0.92)" font-family="serif" font-style="italic" font-weight="400">∫</text>
  <!-- 积分上下限 -->
  <text x="935" y="130" font-size="22" fill="rgba(255,255,255,0.85)" font-family="serif">∞</text>
  <text x="935" y="300" font-size="22" fill="rgba(255,255,255,0.85)" font-family="serif">0</text>
  <!-- 被积函数 -->
  <text x="955" y="200" font-size="38" fill="#fff" font-family="serif" font-style="italic">f(x)dx</text>
  <!-- 函数曲线 -->
  <path d="M 830 330 Q 920 240 1010 300 T 1080 270" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="2.5" stroke-dasharray="6 4"/>
  <!-- 坐标轴 -->
  <line x1="830" y1="340" x2="1080" y2="340" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
  <line x1="830" y1="120" x2="830" y2="340" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
  `
}

/** C++：大号标识 + STL 标签 */
function decorCpp() {
  return `
  <text x="795" y="300" font-size="150" fill="rgba(255,255,255,0.14)" font-family="'Fira Code',monospace">{</text>
  <text x="1075" y="300" font-size="150" fill="rgba(255,255,255,0.14)" font-family="'Fira Code',monospace" text-anchor="end">}</text>
  <text x="940" y="190" font-size="104" font-weight="800" fill="rgba(255,255,255,0.94)" font-family="'Fira Code',monospace" text-anchor="middle">C++</text>
  <text x="940" y="232" font-size="17" fill="rgba(255,255,255,0.72)" font-family="'Fira Code',monospace" text-anchor="middle">#include &lt;iostream&gt;</text>
  <g font-family="'Fira Code',monospace" font-size="15" fill="rgba(255,255,255,0.9)" text-anchor="middle">
    <rect x="800" y="280" width="96" height="30" rx="8" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" stroke-width="1.2"/>
    <text x="848" y="300">vector</text>
    <rect x="908" y="280" width="70" height="30" rx="8" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" stroke-width="1.2"/>
    <text x="943" y="300">map</text>
    <rect x="990" y="280" width="92" height="30" rx="8" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" stroke-width="1.2"/>
    <text x="1036" y="300">string</text>
    <rect x="818" y="332" width="128" height="30" rx="8" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" stroke-width="1.2"/>
    <text x="882" y="352">unique_ptr</text>
    <rect x="958" y="332" width="84" height="30" rx="8" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.5)" stroke-width="1.2"/>
    <text x="1000" y="352">lambda</text>
  </g>
  `
}

/** 咖啡杯 + 蒸汽 */
function decorCoffee() {
  return `
  <g transform="translate(870 160)">
    <!-- 蒸汽 -->
    <path d="M 40 -20 Q 50 -40 40 -60 Q 30 -80 40 -100" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="3" stroke-linecap="round"/>
    <path d="M 70 -20 Q 80 -45 70 -70 Q 60 -90 70 -110" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="3" stroke-linecap="round"/>
    <path d="M 100 -20 Q 110 -40 100 -60 Q 90 -80 100 -100" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3" stroke-linecap="round"/>
    <!-- 杯身 -->
    <path d="M 10 0 L 130 0 L 120 110 Q 118 120 108 120 L 32 120 Q 22 120 20 110 Z" fill="rgba(255,255,255,0.92)" stroke="rgba(255,255,255,1)" stroke-width="2"/>
    <!-- 杯口咖啡液 -->
    <ellipse cx="70" cy="0" rx="60" ry="8" fill="#5d4037"/>
    <!-- 杯把 -->
    <path d="M 130 20 Q 165 20 165 55 Q 165 90 130 90" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="8" stroke-linecap="round"/>
    <!-- 杯身 Java 字样 -->
    <text x="70" y="75" font-size="32" font-weight="700" fill="#5d4037" font-family="'Noto Serif SC',serif" text-anchor="middle">Java</text>
  </g>
  `
}

/** 微分方程：斜率场 + 积分曲线族 */
function decorOdeCurves() {
  const slopes = []
  for (let gx = 845; gx <= 1065; gx += 44) {
    for (let gy = 148; gy <= 316; gy += 42) {
      const dx = (gx - 955) / 110
      const dy = (232 - gy) / 90
      const slope = -dx * dy * 0.85
      const len = 12
      const norm = Math.hypot(1, slope)
      const ux = (len / norm).toFixed(1)
      const uy = ((-slope * len) / norm).toFixed(1)
      slopes.push(`<line x1="${(gx - Number(ux)).toFixed(1)}" y1="${(gy - Number(uy)).toFixed(1)}" x2="${(gx + Number(ux)).toFixed(1)}" y2="${(gy + Number(uy)).toFixed(1)}" stroke="rgba(255,255,255,0.34)" stroke-width="1.6" stroke-linecap="round"/>`)
    }
  }
  function bellPath(amp) {
    const pts = []
    for (let i = 0; i <= 24; i++) {
      const x = 830 + (250 * i) / 24
      const t = (x - 955) / 48
      const y = 232 - amp * Math.exp(-t * t)
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return pts.join(' ')
  }
  return `
  <text x="955" y="114" font-size="22" fill="rgba(255,255,255,0.88)" font-family="serif" font-style="italic" text-anchor="middle">dy/dx = f(x, y)</text>
  <line x1="825" y1="232" x2="1085" y2="232" stroke="rgba(255,255,255,0.42)" stroke-width="1.5"/>
  <line x1="955" y1="128" x2="955" y2="342" stroke="rgba(255,255,255,0.42)" stroke-width="1.5"/>
  ${slopes.join('\n  ')}
  <path d="${bellPath(86)}" fill="none" stroke="#ffd700" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${bellPath(48)}" fill="none" stroke="rgba(255,255,255,0.9)" stroke-width="2.2" stroke-dasharray="6 4" stroke-linejoin="round"/>
  <path d="${bellPath(-82)}" fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `
}

/** 日语假名与语法卡片 */
function decorJapanese() {
  return `
  <text x="1015" y="305" font-size="172" font-weight="800" fill="rgba(255,255,255,0.12)" text-anchor="middle">語</text>
  <rect x="818" y="108" width="136" height="136" rx="22" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.55)" stroke-width="1.8"/>
  <text x="886" y="196" font-size="82" font-weight="700" fill="#fff" text-anchor="middle">あ</text>
  <text x="886" y="228" font-size="12" letter-spacing="2" fill="rgba(255,255,255,0.78)" font-family="'Fira Code',monospace" text-anchor="middle">GOJUON</text>
  <rect x="932" y="196" width="146" height="106" rx="20" fill="rgba(15,23,42,0.34)" stroke="rgba(255,255,255,0.5)" stroke-width="1.6"/>
  <text x="1005" y="246" font-size="34" font-weight="800" fill="#ffd700" font-family="'Fira Code',monospace" text-anchor="middle">ア · N1</text>
  <text x="1005" y="278" font-size="14" fill="rgba(255,255,255,0.86)" text-anchor="middle">語彙 · 文法 · 読解</text>
  <rect x="822" y="324" width="252" height="36" rx="18" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.35)" stroke-width="1.2"/>
  <text x="948" y="348" font-size="15" fill="#fff" letter-spacing="3" text-anchor="middle">は · が · を · に · で</text>
  ${sakuraPetal(1054, 132, 24, 24)}
  ${sakuraPetal(832, 286, 20, -28)}
  `
}

/** 日本留学：鸟居剪影 + 旭日与樱花 + 研究计划标签 */
function decorToriiCampus() {
  return `
  <circle cx="948" cy="206" r="84" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.38)" stroke-width="1.5"/>
  <!-- 鸟居剪影 -->
  <path d="M 836 154 Q 948 136 1060 154 L 1052 168 Q 948 152 844 168 Z" fill="rgba(255,255,255,0.94)"/>
  <rect x="858" y="186" width="180" height="12" rx="4" fill="rgba(255,255,255,0.88)"/>
  <rect x="941" y="162" width="14" height="26" rx="2" fill="rgba(255,255,255,0.82)"/>
  <rect x="882" y="164" width="16" height="138" rx="3" fill="rgba(255,255,255,0.9)"/>
  <rect x="998" y="164" width="16" height="138" rx="3" fill="rgba(255,255,255,0.9)"/>
  <rect x="872" y="298" width="36" height="10" rx="3" fill="rgba(255,255,255,0.75)"/>
  <rect x="988" y="298" width="36" height="10" rx="3" fill="rgba(255,255,255,0.75)"/>
  <!-- 标签 -->
  <rect x="832" y="326" width="112" height="32" rx="16" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/>
  <text x="888" y="347" font-size="14" font-weight="700" fill="#fff" text-anchor="middle">研究計画書</text>
  <rect x="956" y="326" width="108" height="32" rx="16" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/>
  <text x="1010" y="347" font-size="14" font-weight="700" fill="#fff" text-anchor="middle">修士入試</text>
  ${sakuraPetal(834, 122, 22, -18)}
  ${sakuraPetal(1062, 126, 24, 32)}
  ${sakuraPetal(1056, 268, 19, -12)}
  `
}

/** 英语六级：Aa 字标 + 听力声波 + 模块标签 */
function decorEnglishCet() {
  const heights = [22, 42, 60, 34, 72, 48, 28, 64, 44, 26, 54, 36]
  const bars = heights.map((h, i) => {
    const x = 830 + i * 20
    const y = Math.round(278 - h / 2)
    const fill = i % 3 === 1 ? '#ffd700' : 'rgba(255,255,255,0.82)'
    return `<rect x="${x}" y="${y}" width="10" height="${h}" rx="5" fill="${fill}"/>`
  }).join('\n  ')
  return `
  <rect x="822" y="108" width="128" height="114" rx="20" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.52)" stroke-width="1.8"/>
  <text x="886" y="186" font-size="66" font-weight="700" fill="#fff" font-family="Georgia,serif" text-anchor="middle">Aa</text>
  <rect x="964" y="114" width="114" height="46" rx="12" fill="rgba(0,0,0,0.28)" stroke="rgba(255,255,255,0.45)" stroke-width="1.4"/>
  <text x="1021" y="144" font-size="22" font-weight="800" fill="#ffd700" font-family="'Fira Code',monospace" text-anchor="middle">CET-6</text>
  <rect x="964" y="172" width="114" height="46" rx="12" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.4)" stroke-width="1.4"/>
  <text x="1021" y="201" font-size="16" font-weight="700" fill="#fff" font-family="'Fira Code',monospace" text-anchor="middle">TARGET 550+</text>
  ${bars}
  <text x="948" y="346" font-size="13" font-weight="700" letter-spacing="1.8" fill="rgba(255,255,255,0.82)" font-family="'Fira Code',monospace" text-anchor="middle">LISTENING · READING · WRITING</text>
  `
}

/** 独立开发产品：需求验证卡片 + 增长折线 + MVP 标签 */
function decorIndieProduct() {
  return `
  <rect x="816" y="108" width="266" height="156" rx="18" fill="rgba(15,23,42,0.36)" stroke="rgba(255,255,255,0.45)" stroke-width="1.8"/>
  <circle cx="840" cy="130" r="5" fill="#ff5f56"/>
  <circle cx="858" cy="130" r="5" fill="#ffbd2e"/>
  <circle cx="876" cy="130" r="5" fill="#27c93f"/>
  <text x="1062" y="135" font-size="12" font-weight="700" fill="rgba(255,255,255,0.7)" font-family="'Fira Code',monospace" text-anchor="end">MVP · VALIDATION</text>
  <line x1="836" y1="236" x2="1062" y2="236" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/>
  <path d="M 842 226 L 888 216 L 934 196 L 980 184 L 1024 156 L 1056 144 L 1056 236 L 842 236 Z" fill="rgba(255,215,0,0.16)"/>
  <path d="M 842 226 L 888 216 L 934 196 L 980 184 L 1024 156 L 1056 144" fill="none" stroke="#ffd700" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="934" cy="196" r="4.5" fill="#fff"/>
  <circle cx="1024" cy="156" r="4.5" fill="#fff"/>
  <circle cx="1056" cy="144" r="5.5" fill="#ffd700" stroke="#fff" stroke-width="1.5"/>
  <text x="844" y="170" font-size="15" font-weight="700" fill="#fff" font-family="'Fira Code',monospace">LTV &gt; CAC</text>
  <rect x="818" y="284" width="124" height="62" rx="14" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.42)" stroke-width="1.4"/>
  <text x="880" y="311" font-size="13" fill="rgba(255,255,255,0.78)" font-family="'Fira Code',monospace" text-anchor="middle">FIRST SALE</text>
  <text x="880" y="334" font-size="18" font-weight="800" fill="#ffd700" font-family="'Fira Code',monospace" text-anchor="middle">PMF ✓</text>
  <rect x="956" y="284" width="126" height="62" rx="14" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.42)" stroke-width="1.4"/>
  <text x="1019" y="311" font-size="13" fill="rgba(255,255,255,0.78)" font-family="'Fira Code',monospace" text-anchor="middle">SOLO STACK</text>
  <text x="1019" y="334" font-size="17" font-weight="800" fill="#fff" font-family="'Fira Code',monospace" text-anchor="middle">2 WEEKS</text>
  `
}

/** 动态规划：状态转移网格 + 最优决策路径 */
function decorDpGrid() {
  const cells = []
  const highlights = new Set(['0,0', '0,1', '1,1', '1,2', '2,2', '2,3'])
  const vals = [
    ['0', '2', '5', '5'],
    ['0', '3', '7', '9'],
    ['0', '4', '8', '13'],
  ]
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 830 + c * 62
      const y = 148 + r * 58
      const active = highlights.has(`${r},${c}`)
      const fill = active ? 'rgba(255,215,0,0.26)' : 'rgba(255,255,255,0.14)'
      const stroke = active ? '#ffd700' : 'rgba(255,255,255,0.42)'
      cells.push(`<rect x="${x}" y="${y}" width="54" height="48" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2.2 : 1.4}"/>`)
      cells.push(`<text x="${x + 27}" y="${y + 31}" font-size="18" font-weight="700" fill="${active ? '#fff' : 'rgba(255,255,255,0.78)'}" font-family="'Fira Code',monospace" text-anchor="middle">${vals[r][c]}</text>`)
    }
  }
  return `
  <text x="950" y="122" font-size="18" font-weight="700" fill="rgba(255,255,255,0.88)" font-family="'Fira Code',monospace" text-anchor="middle">dp[i][j] = max(dp[i-1][j], ...)</text>
  ${cells.join('\n  ')}
  <path d="M 857 172 L 919 172 L 919 230 L 981 230 L 981 288 L 1043 288" fill="none" stroke="#ffd700" stroke-width="3" stroke-dasharray="5 4" stroke-linecap="round"/>
  <text x="950" y="348" font-size="14" font-weight="700" letter-spacing="1.5" fill="rgba(255,255,255,0.82)" font-family="'Fira Code',monospace" text-anchor="middle">STATE · TRANSITION · OPTIMAL</text>
  `
}

/** 概率统计：正态高斯分布曲线 + 置信阴影 + 贝叶斯公式 */
function decorBellCurve() {
  const pts = []
  const shadePts = ['M 875.0 296.0']
  for (let i = 0; i <= 32; i++) {
    const x = 825 + (250 * i) / 32
    const z = (x - 950) / 46
    const y = 296 - 132 * Math.exp(-0.5 * z * z)
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    if (x >= 875 && x <= 1025) {
      shadePts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
  }
  shadePts.push('L 1025.0 296.0 Z')
  return `
  <text x="950" y="122" font-size="21" font-style="italic" fill="rgba(255,255,255,0.9)" font-family="serif" text-anchor="middle">P(B | A) = P(A | B) P(B) / P(A)</text>
  <path d="${shadePts.join(' ')}" fill="rgba(255,215,0,0.22)"/>
  <line x1="818" y1="296" x2="1082" y2="296" stroke="rgba(255,255,255,0.5)" stroke-width="1.6"/>
  <line x1="950" y1="150" x2="950" y2="304" stroke="rgba(255,255,255,0.55)" stroke-width="1.5" stroke-dasharray="5 4"/>
  <path d="${pts.join(' ')}" fill="none" stroke="#ffd700" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="950" y="322" font-size="15" fill="rgba(255,255,255,0.86)" font-family="serif" font-style="italic" text-anchor="middle">μ</text>
  <text x="896" y="322" font-size="13" fill="rgba(255,255,255,0.7)" font-family="serif" font-style="italic" text-anchor="middle">μ−σ</text>
  <text x="1004" y="322" font-size="13" fill="rgba(255,255,255,0.7)" font-family="serif" font-style="italic" text-anchor="middle">μ+σ</text>
  <text x="950" y="352" font-size="13" font-weight="700" letter-spacing="1.8" fill="rgba(255,255,255,0.8)" font-family="'Fira Code',monospace" text-anchor="middle">BAYES · GAUSSIAN · MLE</text>
  `
}

/** 京阿尼与少女乐队：胶片取景框 + 旋律五线谱 + 樱花 */
function decorSakuraMusic() {
  const staffLines = [0, 1, 2, 3, 4]
    .map((i) => `<line x1="822" y1="${214 + i * 11}" x2="1078" y2="${214 + i * 11}" stroke="rgba(255,255,255,0.34)" stroke-width="1.3"/>`)
    .join('\n  ')
  return `
  <!-- 取景框四角 -->
  <path d="M 824 134 L 824 114 L 846 114 M 1054 114 L 1076 114 L 1076 134 M 824 302 L 824 322 L 846 322 M 1054 322 L 1076 322 L 1076 302" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.4" stroke-linecap="round"/>
  <text x="950" y="142" font-size="13" font-weight="700" letter-spacing="2.5" fill="rgba(255,255,255,0.78)" font-family="'Fira Code',monospace" text-anchor="middle">REC · 24 FPS · YOUTH</text>
  ${staffLines}
  <!-- 旋律曲线与音符 -->
  <path d="M 826 248 Q 888 192 950 232 T 1074 206" fill="none" stroke="#ffd700" stroke-width="2.6" stroke-linecap="round"/>
  <g fill="#fff">
    <ellipse cx="876" cy="236" rx="7.5" ry="5.5" transform="rotate(-18 876 236)"/>
    <line x1="882" y1="235" x2="882" y2="198" stroke="#fff" stroke-width="2.2"/>
    <ellipse cx="944" cy="225" rx="7.5" ry="5.5" transform="rotate(-18 944 225)"/>
    <line x1="950" y1="224" x2="950" y2="186" stroke="#fff" stroke-width="2.2"/>
    <line x1="882" y1="198" x2="950" y2="186" stroke="#fff" stroke-width="3.2"/>
    <ellipse cx="1018" cy="214" rx="7.5" ry="5.5" fill="#ffd700" transform="rotate(-18 1018 214)"/>
    <line x1="1024" y1="213" x2="1024" y2="176" stroke="#ffd700" stroke-width="2.2"/>
  </g>
  ${sakuraPetal(850, 168, 24, -22)}
  ${sakuraPetal(1046, 160, 22, 28)}
  ${sakuraPetal(912, 290, 20, 42)}
  ${sakuraPetal(1038, 286, 25, -14)}
  <text x="950" y="352" font-size="13" font-weight="700" letter-spacing="2" fill="rgba(255,255,255,0.82)" font-family="'Fira Code',monospace" text-anchor="middle">KYOANI · GIRLS BAND · ESSAY</text>
  `
}

// ============================================================
// 工具：单片樱花花瓣
// ============================================================
function sakuraPetal(cx, cy, size, rotate) {
  return `<g transform="translate(${cx} ${cy}) rotate(${rotate}) scale(${(size / 30).toFixed(2)})">
    <path d="M 0 -14 C 5 -12 7 -6 3 -2 C 6 0 7 3 2 4 C 4 7 1 11 -4 8 C -2 11 -7 11 -7 5 C -10 7 -13 3 -9 -1 C -13 -4 -10 -11 -5 -8 C -7 -12 -1 -14 0 -14 Z" fill="rgba(255,255,255,0.85)"/>
  </g>`
}

// ============================================================
// SVG 组装
// ============================================================
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function visualWidth(text) {
  return [...text].reduce((sum, char) => sum + ((char.codePointAt(0) ?? 0) <= 0xff ? 0.55 : 1), 0)
}

function wrapTitle(title, maxWidth = 18) {
  const tokens = String(title).match(/[A-Za-z0-9+#.]+(?:['’_-][A-Za-z0-9+#.]+)*|\s+|./gu) ?? []
  const lines = [[]]
  let truncated = false

  for (const rawToken of tokens) {
    const token = /^\s+$/u.test(rawToken) ? ' ' : rawToken
    const line = lines.at(-1)
    const candidate = `${line.join('')}${line.length ? token : token.trimStart()}`

    if (visualWidth(candidate) <= maxWidth) {
      line.push(line.length ? token : token.trimStart())
      continue
    }

    if (lines.length === 1) {
      const nextToken = token.trimStart()
      lines.push(nextToken ? [nextToken] : [])
      continue
    }

    truncated = true
    break
  }

  if (truncated) {
    const lastLine = lines.at(-1)
    while (lastLine.length && visualWidth(`${lastLine.join('').trimEnd()}…`) > maxWidth) lastLine.pop()
    lastLine.push('…')
  }

  return lines.map((line) => line.join('').trim())
}

function makeSvg({ title, subtitle, gradient, decor, date, issue }) {
  const [c1, c2] = gradient
  const titleLines = wrapTitle(title)
  // 左侧文字区从 x=80 开始，插画面板从 x=760 开始。长标题如果固定 43/50px，
  // 会横穿到插画上（观感像“花屏”），所以按最长一行收窄字号，让标题始终留在文字区。
  const longestLine = titleLines.reduce((max, line) => Math.max(max, visualWidth(line)), 0)
  const baseTitleSize = titleLines.length > 1 || visualWidth(title) > 15 ? 43 : 50
  const titleSize = Math.min(baseTitleSize, Math.max(30, Math.floor(660 / Math.max(longestLine, 1))))
  const titleSvg = titleLines
    .map((line, index) => `<tspan x="80" y="${270 + index * 62}">${esc(line)}</tspan>`)
    .join('')
  const dateText = new Date(date).toISOString().slice(0, 10).replaceAll('-', ' / ')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675" font-family="'Noto Sans SC','Microsoft YaHei','PingFang SC',sans-serif">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/>
      <stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#050816" stop-opacity="0.34"/>
      <stop offset="0.62" stop-color="#050816" stop-opacity="0.10"/>
      <stop offset="1" stop-color="#050816" stop-opacity="0.24"/>
    </linearGradient>
    <pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse">
      <path d="M 42 0 L 0 0 0 42" fill="none" stroke="#fff" stroke-opacity="0.055" stroke-width="1"/>
    </pattern>
    <clipPath id="art-clip"><rect x="760" y="76" width="368" height="440" rx="32"/></clipPath>
  </defs>

  <rect width="1200" height="675" fill="url(#bg)"/>
  <rect width="1200" height="675" fill="url(#shade)"/>
  <rect width="1200" height="675" fill="url(#grid)"/>
  <path d="M -80 610 L 760 -80 L 910 -80 L 70 690 Z" fill="#fff" opacity="0.045"/>
  <circle cx="1160" cy="-20" r="260" fill="#fff" opacity="0.06"/>

  <text x="80" y="78" font-size="18" font-weight="700" letter-spacing="4" fill="#fff" opacity="0.82">SAKIKO / FIELD NOTES</text>
  <text x="1120" y="78" font-size="18" font-weight="700" letter-spacing="2" text-anchor="end" fill="#fff" opacity="0.82">NO. ${issue}</text>
  <line x1="80" y1="104" x2="1120" y2="104" stroke="#fff" stroke-opacity="0.28"/>

  <g>
    <rect x="80" y="154" width="${Math.round(Math.min(440, Math.max(128, visualWidth(subtitle) * 16.6 + 38)))}" height="38" rx="19" fill="#fff" opacity="0.18"/>
    <text x="98" y="179" font-size="15" font-weight="700" letter-spacing="1.2" fill="#fff">${esc(subtitle)}</text>
  </g>

  <text font-size="${titleSize}" font-weight="750" fill="#fff" letter-spacing="-1">${titleSvg}</text>
  <line x1="80" y1="${titleLines.length > 1 ? 376 : 322}" x2="650" y2="${titleLines.length > 1 ? 376 : 322}" stroke="#fff" stroke-opacity="0.5"/>
  <text x="80" y="${titleLines.length > 1 ? 420 : 366}" font-size="21" fill="#fff" opacity="0.84">${esc(subtitle)}</text>

  <rect x="760" y="76" width="368" height="440" rx="32" fill="#fff" opacity="0.09" stroke="#fff" stroke-opacity="0.28"/>
  <g clip-path="url(#art-clip)" transform="translate(-10 28) scale(0.96)">${decor()}</g>
  <text x="1102" y="492" text-anchor="end" font-size="13" letter-spacing="2" fill="#fff" opacity="0.58">VISUAL INDEX / ${issue}</text>

  <line x1="80" y1="560" x2="1120" y2="560" stroke="#fff" stroke-opacity="0.28"/>
  <text x="80" y="608" font-size="17" letter-spacing="2" fill="#fff" opacity="0.72">${dateText}</text>
  <text x="1120" y="608" text-anchor="end" font-size="17" letter-spacing="2" fill="#fff" opacity="0.72">SAKIKOBLOG.INFO</text>
  <circle cx="80" cy="636" r="4" fill="#fff" opacity="0.75"/>
  <line x1="96" y1="636" x2="270" y2="636" stroke="#fff" stroke-opacity="0.3"/>
</svg>
`
}

function main() {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true })

  const configs = loadCoverConfigs()
  let generated = 0
  let skipped = 0

  for (const cfg of configs) {
    const file = path.join(OUT_DIR, `${cfg.slug}.svg`)
    const nextSvg = makeSvg(cfg)
    // 按生成内容比对而非脚本 mtime：修改封面脚本新增单篇主题时，
    // 其余 20+ 张内容未变的封面与对应的 WebP 分享图不会被无谓重写。
    if (existsSync(file) && readFileSync(file, 'utf8') === nextSvg) {
      skipped++
      continue
    }
    writeFileSync(file, nextSvg, 'utf8')
    generated++
  }
  console.log(`  ✓ 封面生成完成 v3: ${generated} 张更新, ${skipped} 张跳过 (共 ${configs.length} 张)`)
}

main()
