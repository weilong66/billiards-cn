#!/usr/bin/env node
/**
 * Translate the crossdeployed arena bundle (dist/arena.js) to Simplified
 * Chinese. It has its own zh-Hant dictionary (same 97 keys as the lobby,
 * handled by the shared module) plus hardcoded English UI strings that
 * bypass the dictionary. Run after `patch-lobby-local.mjs`; idempotent.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { replaceZhDictionary } from "./zh-dict.mjs"

const target = fileURLToPath(new URL("../dist/arena.js", import.meta.url))
let source = readFileSync(target, "utf8")
let changed = false

function replaceOnce(before, after, label) {
  if (!source.includes(before)) {
    if (source.includes(after)) return true
    console.error(`[translate-arena-zh] ${label}: pattern not found`)
    return false
  }
  source = source.split(before).join(after)
  changed = true
  return true
}

// 1. Shared zh dictionary + language label.
const zhResult = replaceZhDictionary(source, "translate-arena-zh")
source = zhResult.source
if (zhResult.error) process.exit(1)
if (zhResult.changed) changed = true

replaceOnce(
  'label:"\\u7E41\\u9AD4\\u4E2D\\u6587"',
  'label:"\\u7B80\\u4F53\\u4E2D\\u6587"',
  "language label"
)

// 2. Hardcoded English UI strings (context-bearing, minified substrings).
//    Dictionary keys such as "Select game variant" / "Use these parameters"
//    are intentionally left alone — the selector modal runs them through the
//    translation function, which already resolves them to Simplified text.
const uiText = [
  // header / navigation
  ['aria-label="Billiards lobby"', 'aria-label="台球大厅"'],
  ["Back to lobby\n      </button>", "返回大厅\n      </button>"],
  // section headings (rendered raw via ${this.heading})
  ['heading="Active Arenas"', 'heading="进行中的竞技场"'],
  ['aria-label="Active Arenas"', 'aria-label="进行中的竞技场"'],
  ['aria-label="Completed Arenas"', 'aria-label="已结束的竞技场"'],
  [
    '<h2 class="title">Completed Arenas</h2>',
    '<h2 class="title">已结束的竞技场</h2>',
  ],
  // empty / error states
  ["Could not load arenas.", "无法加载竞技场。"],
  [
    '<div class="empty">No active Arenas.</div>',
    '<div class="empty">暂无进行中的竞技场。</div>',
  ],
  [
    '<div class="empty">No completed Arenas.</div>',
    '<div class="empty">暂无已结束的竞技场。</div>',
  ],
  // create form
  ['<h2 class="title">Create Arena</h2>', '<h2 class="title">创建竞技场</h2>'],
  ['aria-label="Display name"', 'aria-label="显示名称"'],
  ['<label for="duration">Duration', '<label for="duration">时长'],
  ["<label>Game type</label>", "<label>球类</label>"],
  [
    '<option value="10">10 minutes</option>',
    '<option value="10">10 分钟</option>',
  ],
  [
    '<option value="30">30 minutes</option>',
    '<option value="30">30 分钟</option>',
  ],
  [
    'title="10 mins Three Cushion (mini, race to 7)"',
    'title="10 分钟三库开伦（迷你桌，抢 7 分）"',
  ],
  [
    'title="10 mins Nine Ball (mini, freeaim)"',
    'title="10 分钟九号球（迷你桌，自由瞄准）"',
  ],
  [
    'title="10 mins Eight Ball (mini, freeaim)"',
    'title="10 分钟八号球（迷你桌，自由瞄准）"',
  ],
  [">3-Cushion</span", ">三库开伦</span"],
  [">9-Ball</span", ">九号球</span"],
  [">8-Ball</span", ">八号球</span"],
  [">\n              Custom\n", ">\n              自定义\n"],
  // created arena panel
  [
    '<h2 class="title success">Arena created</h2>',
    '<h2 class="title success">竞技场已创建</h2>',
  ],
  ['aria-label="Arena URL"', 'aria-label="竞技场链接"'],
  [">Copy</button>", ">复制</button>"],
  ["Share this URL to invite players.", "分享此链接邀请玩家。"],
  [" minutes ·", " 分钟 ·"],
  // arena list items
  ['title="Winner: ${', 'title="获胜者：${'],
  ['title="Arena winner (${', 'title="竞技场获胜者（${'],
  [
    'aria-label="Arena trophy - view arena ${',
    'aria-label="竞技场奖杯 - 查看竞技场 ${',
  ],
  // hourly arena presets (used as creatorName for auto-created arenas)
  ['"Nine Ball Mini Hourly Arena"', '"九号球迷你每小时竞技场"'],
  ['"Eight Ball Mini Hourly Arena"', '"八号球迷你每小时竞技场"'],
  ['"Snooker Mini Hourly Arena"', '"斯诺克迷你每小时竞技场"'],
  ['"Sagu Mini Hourly Arena"', '"四球迷你每小时竞技场"'],
  ['"Sagu Mini Night Arena"', '"四球迷你夜间竞技场"'],
  ['"Sagu Night Arena"', '"四球夜间竞技场"'],
  // status / errors
  ['${e?"ended":"ends"}', '${e?"已结束":"结束"}'],
  ['"Choose game parameters first."', '"请先选择对局参数。"'],
  ['"Unable to create Arena."', '"无法创建竞技场。"'],
  ['"Unable to load Arenas."', '"无法加载竞技场。"'],
  ["`Create failed (${e.status})`", "`创建失败（${e.status}）`"],
  ["`Unable to load Arenas (${e.status})`", "`无法加载竞技场（${e.status}）`"],
  [
    "`Unable to reload Arenas (${e.status})`",
    "`无法重新加载竞技场（${e.status}）`",
  ],
  ['<a href="./lobby.html">Billiards</a', '<a href="./lobby.html">台球</a'],
]

for (const [before, after] of uiText) {
  replaceOnce(before, after, `ui: ${before}`)
}

if (changed) {
  writeFileSync(target, source)
  console.log("[translate-arena-zh] wrote dist/arena.js")
} else {
  console.log("[translate-arena-zh] all translations already applied")
}
