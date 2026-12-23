#!/usr/bin/env node
/**
 * Translate the English copy in dist/arena.html's footer (the "Thanks for
 * playing" site-links panel) into Simplified Chinese. Proper nouns, brand
 * names, URLs and other pages' multi-language showcases are left untouched.
 * Run after `patch-lobby-local.mjs`; idempotent.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const target = fileURLToPath(new URL("../dist/arena.html", import.meta.url))
let source = readFileSync(target, "utf8")
let changed = false

function replaceOnce(before, after, label) {
  if (!source.includes(before)) {
    if (source.includes(after)) return true
    console.error(`[translate-html-zh] ${label}: pattern not found`)
    return false
  }
  source = source.split(before).join(after)
  changed = true
  return true
}

// Document chrome + standalone narrative text nodes (no surrounding <a>).
const text = [
  ['<html lang="en">', '<html lang="zh-Hans">'],
  [
    'content="Free hourly billiards arenas for nine-ball, eight-ball and snooker. Join, play under the clock, compare scores and climb the leaderboard — no account needed."',
    'content="免费的九号球、八号球与斯诺克每小时台球竞技场。加入后在限时内对局、比拼分数、登上排行榜，无需注册账号。"',
  ],
  ["<title>Billiards Arena</title>", "<title>台球竞技场</title>"],
  ["<h1 hidden>Billiards Arena</h1>", "<h1 hidden>台球竞技场</h1>"],
  ['aria-label="Billiards pages"', 'aria-label="台球页面"'],
  ["Thanks for playing on tailuge/billiards", "感谢游玩 tailuge/billiards"],
  ["<h2>Play</h2>", "<h2>开始游戏</h2>"],
  ["<h2>Features</h2>", "<h2>功能特性</h2>"],
  ["<h2>Elsewhere</h2>", "<h2>其他平台</h2>"],
  // play list — narrative fragments
  [
    "make a break and share replay link with friends",
    "开球并与朋友分享回放链接",
  ],
  [
    "the ultimate test of physics and player (average on both counts).",
    "对物理与玩家的终极考验（两者平均水平都如此）。",
  ],
  ["You need the", "你需要"],
  ["to drill specific shots.", "来专门练习特定球型。"],
  ["Korean four-ball carom game. Try", "韩式四球开伦游戏。试试"],
  [
    "we await the first 147 submission to the leaderboard.",
    "我们期待排行榜上出现第一个满分杆 147。",
  ],
  ["try it in Hi-Res mode!", "试试高分辨率模式！"],
  ["Play vs the", "挑战"],
  ["pool lobby.", "台球大厅。"],
  ["Try to get on the leaderboard of highest", "努力登上最高"],
  ["hosted on Vercel.", "排行榜（由 Vercel 托管）。"],
  [
    "Inspect physics and tweak constants using",
    "用以下工具查看物理参数并调整常量：",
  ],
  ["Set up trick shots and", "设置花式球型并"],
  ["Tune three cushion", "调整三库开伦"],
  ["optimise", "优化"],
  ["parameters.", "参数。"],
  ["Parallel", "并行"],
  ["tuning using", "调优，使用"],
  ["Three cushion trainer and", "三库开伦训练器与"],
  ["sensitivity analysis", "敏感度分析"],
  ["from an excellent", "来自一个优秀的"],
  ["of this project.", "项目的分支。"],
  ["Another great fork for", "另一个很棒的分支："],
  ["Generate SVG and PNG", "生成 SVG 和 PNG"],
  ["of shots for blog posts.", "用于博客文章的击球图示。"],
  [
    "Race again the clock to clear the table in a",
    "与时间赛跑，在限时内清台：",
  ],
  ["Customise your", "自定义你的"],
  ["for other players to see", "让其他玩家看到"],
  ["Sit a hand curated", "参加精心设计的"],
  ["to assess your level of play.", "来评估你的水平。"],
  [
    "Invite friends and play to win as many games as you can in 30 mins",
    "邀请朋友，在 30 分钟内尽可能多地赢下比赛",
  ],
  ["style)", "风格）"],
  // features
  [
    "Backspin, sidespin and cushion bounces well modeled.",
    "精确模拟了缩杆、塞球和库边反弹。",
  ],
  ["Record and playback breaks.", "录制并回放单杆击球。"],
  [
    "Two player online mode with nchan nginx server.",
    "基于 nchan nginx 服务器的双人在线模式。",
  ],
  [
    "Nine ball, snooker, three cushion and Sagu billiards rules.",
    "支持九号球、斯诺克、三库开伦和四球规则。",
  ],
  [
    "Presentation using WebGL in any modern browser on mobile, linux,",
    "通过 WebGL 在手机、Linux、Mac 或 Windows 的",
  ],
  ["mac or windows.", "任意现代浏览器中呈现。"],
  [
    "Deploys to GitHub Pages, Vercel and Render with GitHub Actions.",
    "通过 GitHub Actions 部署到 GitHub Pages、Vercel 和 Render。",
  ],
  [
    "Runs on and was developed mostly on a potato e.g. Raspberry Pi 4.",
    "可在低性能设备（如树莓派 4）上运行，且主要在其上开发。",
  ],
  // standalone "and" text nodes between two links (Claw/and/TheFarJaw etc.)
  [
    '\n              and\n              <a href="/?bot=TheFarJaw"',
    '\n              和\n              <a href="/?bot=TheFarJaw"',
  ],
  [
    '\n              and\n              <a href="https://tailuge.github.io/billiards/dist/fit/viewer"',
    '\n              和\n              <a href="https://tailuge.github.io/billiards/dist/fit/viewer"',
  ],
  [
    '\n              and\n              <a href="/wall"',
    '\n              和\n              <a href="/wall"',
  ],
]

// Anchor texts: the word appears both as link label (>word</a) and inside an
// href URL. Translate only the `>word</a` form so URLs stay intact.
const anchors = [
  [">Nine ball</a", ">九号球</a"],
  [">Three cushion billiards</a", ">三库开伦</a"],
  [">beginner mode</a", ">新手模式</a"],
  [">practice mode</a", ">练习模式</a"],
  [">Sagu</a", ">四球</a"],
  [">sagu on a 5ft table</a", ">5 英尺球桌上的四球</a"],
  [">Snooker</a", ">斯诺克</a"],
  [">8-Ball</a", ">八号球</a"],
  [">Multiplayer online</a", ">在线多人</a"],
  [">breaks</a", ">单杆得分</a"],
  [">diagrams</a", ">图表</a"],
  [">practice</a", ">练习</a"],
  [">physics</a", ">物理</a"],
  [">parameter</a", ">参数</a"],
  [">sensitivity analysis</a", ">敏感度分析</a"],
  [">fork</a", ">分支</a"],
  [">Italian 5 pin</a", ">意大利五球</a"],
  [">speedrun</a", ">极速清台</a"],
  [">cue</a", ">球杆</a"],
  [">emblem</a", ">徽章</a"],
  [">exam</a", ">测验</a"],
  [">hourly arenas</a", ">限时竞技场</a"],
]

for (const [before, after] of text) replaceOnce(before, after, before)
for (const [before, after] of anchors) {
  if (before === after) continue
  replaceOnce(before, after, before)
}

if (changed) {
  writeFileSync(target, source)
  console.log("[translate-html-zh] wrote dist/arena.html")
} else {
  console.log("[translate-html-zh] all translations already applied")
}
