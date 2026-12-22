#!/usr/bin/env node
/**
 * Translate the crossdeployed challenge / map / reveal / speedrun bundles to
 * Simplified Chinese. These bundles share the same zh-Hant dictionary (shared
 * module) and a common set of hardcoded English UI strings from @tailuge/
 * messaging's shared components. Run after `patch-lobby-local.mjs`; idempotent.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { replaceZhDictionary } from "./zh-dict.mjs"

// Hardcoded English UI shared by all messaging bundles. Context-bearing
// minified substrings so we never touch JS keys, variable names or dictionaries.
const commonUi = [
  ['aria-label="Billiards lobby"', 'aria-label="台球大厅"'],
  [">Arenas</a>", ">竞技场</a>"],
  [
    "\n                      Cue\n                    </button>",
    "\n                      球杆\n                    </button>",
  ],
  [
    "\n                      Wall\n                    </button>",
    "\n                      装饰\n                    </button>",
  ],
  [">Usage</a", ">用量</a"],
  [">Contribute</a", ">贡献</a"],
  [">Support</a", ">支持</a"],
  ["Loading…", "加载中…"],
  ["Could not load stats.", "无法加载统计。"],
  ["No messages yet", "暂无消息"],
  ["Copied!", "已复制！"],
  ['aria-label="Message text"', 'aria-label="消息内容"'],
  ['placeholder="Message…"', 'placeholder="输入消息…"'],
  ['for="pref-dark-mode">Dark mode<', 'for="pref-dark-mode">深色模式<'],
  ['for="pref-flip-x">Flip X Axis<', 'for="pref-flip-x">翻转 X 轴<'],
  [
    'for="pref-notifications">Enable notifications<',
    'for="pref-notifications">启用通知<',
  ],
  ['for="pref-proxy">Use proxy to connect<', 'for="pref-proxy">使用代理连接<'],
  ['aria-label="Display name"', 'aria-label="显示名称"'],
  [">Quality:", ">画质："],
  ["Download for Android", "下载安卓版"],
  // The shared top bar's online pill and the odd-count nudge. Both ship as
  // escaped Korean in the minified bundles, so match the escape sequences.
  [
    "온라인&nbsp;<strong>${this._onlineUsers}</strong>명",
    "\\u5728\\u7EBF&nbsp;<strong>${this._onlineUsers}</strong>\\u4EBA",
  ],
  [
    "\\uC628\\uB77C\\uC778 ${this._onlineUsers}\\uBA85",
    "\\u5728\\u7EBF ${this._onlineUsers}\\u4EBA",
  ],
  [
    "\\uD63C\\uC790 \\uBA39\\uC9C0 \\uB9D0\\uACE0 \\uAC19\\uC774 \\uBA39\\uC5B4\\uC694!",
    "\\u522B\\u72EC\\u5403\\uFF0C\\u4E00\\u8D77\\u5403\\u5427\\uFF01",
  ],
  [
    "\\u2014 \\uB85C\\uBE44 \\uC5F4\\uAE30",
    "\\u2014 \\u6253\\u5F00\\u5927\\u5385",
  ],
  ['?"\\uB85C\\uBE44 \\uC5F4\\uAE30":"Back to the lobby"', '?"\\u6253\\u5F00\\u5927\\u5385":"\\u8FD4\\u56DE\\u5927\\u5385"'],
  ['?"\\uB85C\\uBE44":"Lobby"', '?"\\u5927\\u5385":"\\u8FD4\\u56DE\\u5927\\u5385"'],
]

// reveal-only card management strings. A `before` may be an array of
// alternatives: the bundle may already be half-translated by an older patch.
const revealUi = [
  [
    'title="Clear all revealed cards and restore deleted pictures"',
    'title="清除所有已翻开的卡片并恢复已删除的图片"',
  ],
  [
    '<h2 id="collection-heading" hidden>Picture collection</h2>',
    '<h2 id="collection-heading" hidden>图片收藏</h2>',
  ],
  ['title="Remove from collection"', 'title="从收藏中移除"'],
  [
    ">\n                    Reset decks\n                  </button>",
    ">\n                    重置牌组\n                  </button>",
  ],
  [
    'aria-label="Reset deck — clear all revealed cards and restore the full deck"',
    'aria-label="重置牌组 — 清除所有已翻开的卡片并恢复完整牌组"',
  ],
  [
    [
      "\n            Play billiards to uncover hidden pictures. Each successful pot\n            reveals another part of the mystery image.\n          </p>",
      "\n            Play billiards to uncover hidden pictures. Each successful pot\n            揭示神秘图片的另一部分。\n          </p>",
    ],
    "\n            打台球揭开隐藏图片。每成功打进一颗球，\n            神秘图片就会显现另一部分。\n          </p>",
  ],
  ['aria-label="Deck"', 'aria-label="牌组"'],
  ['title="Show the ${s.label} deck"', 'title="显示${s.label}牌组"'],
  [
    'title="${s?e.name:"Mystery picture"}"',
    'title="${s?e.name:"神秘图片"}"',
  ],
  ["Mystery picture \\u2014 ${c}", "神秘图片 \\u2014 ${c}"],
  ["completed, tap for actions", "已完成，点击操作"],
  [
    "play to reveal, ${o} star rating, tap to flip",
    "打球揭开，${o} 星难度，点击翻牌",
  ],
  [" out of 5 stars", " 星（满分 5 星）"],
  ["View ${e.name} on Wikipedia", "在维基百科查看${e.name}"],
  ['title="Share"', 'title="分享"'],
  ["Share ${e.name}", "分享${e.name}"],
  ['aria-label="Remove ${e.name} from collection"', 'aria-label="从收藏中移除${e.name}"'],
  ['title="Replay"', 'title="回放"'],
  ["Replay ${e.name}", "回放${e.name}"],
  ['aria-label="Play ${e.name}"', 'aria-label="开始${e.name}"'],
  ["▶ Play", "▶ 开始"],
  [
    '`${e} revealed card${e===1?"":"s"}`',
    "`${e} 张已揭开的卡片`",
  ],
  [
    '`${t} deleted picture${t===1?"":"s"}`',
    "`${t} 张已删除的图片`",
  ],
  [
    '`Reset deck? This clears ${i.join(" and ")}, setting every card back to unsolved.`',
    "`重置牌组？这将清除${i.join(\"和\")}，把所有卡片恢复为未解开。`",
  ],
  [
    '"No pictures left \\u2014 press Reset deck to restore the wall."',
    '"图片已全部移除 —— 点击重置牌组恢复。"',
  ],
  ['"No pictures in this deck yet."', '"此牌组还没有图片。"'],
  ['"Loading pictures\\u2026"', '"图片加载中…"'],
  // Deck switch labels and titles, shown above the card wall.
  ['label:"K-idols"', 'label:"韩国爱豆"'],
  ['title:"K-Pot Idol"', 'title:"翻牌爱豆"'],
  ['label:"\\u7231\\u8C46"', 'label:"中华爱豆"'],
  ['title:"C-Pot Idol"', 'title:"中华爱豆"'],
  ['label:"Taipei"', 'label:"台北"'],
  ['title:"Taipei"', 'title:"台北"'],
  ['label:"SuperCars"', 'label:"超跑"'],
  ['title:"SuperCars"', 'title:"超跑"'],
  ['label:"Pokemon"', 'label:"宝可梦"'],
  ['title:"Pok\\xE9pot"', 'title:"宝可梦翻牌"'],
  ['label:"Star Wars"', 'label:"星球大战"'],
  ['title:"Star Wars"', 'title:"星球大战"'],
  ['label:"\\u30A2\\u30CB\\u30E1"', 'label:"动漫"'],
  ['title:"\\u30A2\\u30CB\\u30E1"', 'title:"动漫"'],
  ['label:"\\u6F2B\\u753B"', 'label:"漫画"'],
  ['title:"\\u6F2B\\u753B"', 'title:"漫画"'],
  [
    'label:"\\uC57C\\uC2DD \\uB300\\uC794\\uCE58"',
    'label:"夜宵盛宴"',
  ],
  [
    'title:"\\uC57C\\uC2DD \\uB300\\uC794\\uCE58"',
    'title:"夜宵盛宴"',
  ],
  ['label:"Stars"', 'label:"明星"'],
  ['title:"Stars"', 'title:"明星"'],
]

const targets = [
  { file: "dist/challenge/challenge.js", label: "challenge", ui: commonUi },
  { file: "dist/map/map.js", label: "map", ui: commonUi },
  {
    file: "dist/reveal/reveal.js",
    label: "reveal",
    ui: [...commonUi, ...revealUi],
  },
]

function translate(target) {
  const path = fileURLToPath(new URL(`../${target.file}`, import.meta.url))
  let source = readFileSync(path, "utf8")
  let changed = false

  const zhResult = replaceZhDictionary(source, target.label)
  source = zhResult.source
  if (zhResult.error) return
  if (zhResult.changed) changed = true

  // language label
  const labelBefore = 'label:"\\u7E41\\u9AD4\\u4E2D\\u6587"'
  const labelAfter = 'label:"\\u7B80\\u4F53\\u4E2D\\u6587"'
  if (source.includes(labelAfter)) {
    // already applied
  } else if (source.includes(labelBefore)) {
    source = source.split(labelBefore).join(labelAfter)
    changed = true
  } else {
    console.error(`[${target.label}] language label not found`)
  }

  for (const [before, after] of target.ui) {
    if (source.includes(after)) continue
    const alternatives = Array.isArray(before) ? before : [before]
    const found = alternatives.find((pattern) => source.includes(pattern))
    if (!found) {
      console.error(
        `[${target.label}] ui pattern not found: ${JSON.stringify(before)}`
      )
      continue
    }
    source = source.split(found).join(after)
    changed = true
  }

  if (changed) {
    writeFileSync(path, source)
    console.log(`[translate-${target.label}] wrote ${target.file}`)
  } else {
    console.log(`[translate-${target.label}] all translations already applied`)
  }
}

for (const t of targets) translate(t)

// speedrun.js has no dictionary; only one visible "Rankings" label (the other
// occurrences are JS function names / comments, matched by exact markup).
{
  const path = fileURLToPath(
    new URL("../dist/speedrun/speedrun.js", import.meta.url)
  )
  let source = readFileSync(path, "utf8")
  const before = ">Rankings<"
  const after = ">排行榜<"
  if (source.includes(before)) {
    source = source.split(before).join(after)
    writeFileSync(path, source)
    console.log("[translate-speedrun] wrote dist/speedrun/speedrun.js")
  } else if (source.includes(after)) {
    console.log("[translate-speedrun] all translations already applied")
  } else {
    console.error("[translate-speedrun] Rankings label not found")
  }
}
