#!/usr/bin/env node
/**
 * The crossdeployed lobby bundle ships a Traditional Chinese pack (zh-Hant)
 * and a large set of hardcoded English UI strings. This script rewrites them
 * to Simplified Chinese so a Chinese-speaking player sees one consistent
 * language. Run after `patch-lobby-local.mjs`; safe to run repeatedly.
 *
 * Everything is matched against exact minified substrings. If a pattern is
 * missing we report it rather than silently doing nothing, so an upstream
 * change to @tailuge/messaging is caught instead of leaving stale text.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { replaceZhDictionary } from "./zh-dict.mjs"

const target = fileURLToPath(new URL("../dist/lobby.js", import.meta.url))
let source = readFileSync(target, "utf8")
let changed = false

function replaceOnce(before, after, label) {
  if (!source.includes(before)) {
    if (source.includes(after)) return true
    console.error(`[translate-lobby-zh] ${label}: pattern not found`)
    return false
  }
  source = source.split(before).join(after)
  changed = true
  return true
}

// ---------------------------------------------------------------------------
// 1. The zh dictionary is a JS object literal with \uXXXX escapes. Replace the
//    whole block with a hand-written Simplified Chinese version so every
//    g.t() call in zh mode resolves to Simplified text.
// ---------------------------------------------------------------------------
// Replace the zh dictionary block with the shared Simplified Chinese version.
const zhResult = replaceZhDictionary(source, "translate-lobby-zh")
source = zhResult.source
if (zhResult.error) process.exit(1)
if (zhResult.changed) changed = true

// ---------------------------------------------------------------------------
// 2. Language switch label: "繁體中文" -> "简体中文". The literal is \u escaped.
// ---------------------------------------------------------------------------
replaceOnce(
  'label:"\\u7E41\\u9AD4\\u4E2D\\u6587"',
  'label:"\\u7B80\\u4F53\\u4E2D\\u6587"',
  "language label"
)

// ---------------------------------------------------------------------------
// 3. MOTD ("message of the day") rotating tips. The bundle has an English
//    array Mi and a Korean array Ri, selected by Ui = ko ? Ri : Mi. Insert a
//    Simplified Chinese array and route zh to it.
// ---------------------------------------------------------------------------
const zhMotd = [
  '本游戏免费畅玩，并在 <a href="https://github.com/tailuge/billiards" target="_blank">GitHub</a> 开源',
  "可在右上角的选项菜单中选择画质设置。",
  '马瑟花式球回放：<a href="./reveal/reveal.html" rel="nofollow">点这里</a>。',
  "点击屏幕右上角的用户徽章即可修改名字。",
  "可在右上角的选项菜单中翻转瞄准方向。",
  "邀请朋友一起玩，在设置面板分享链接即可。",
  "按住鼠标右键拖动，可为三库开伦和走位练习画线。",
  '你知道<a href="https://www.youtube.com/watch?v=ArNBvY1uEUo" target="_blank">三库开伦</a>的规则吗？这是终极挑战。',
  '感谢你游玩斯诺克、台球和三库开伦，项目在 <a href="https://github.com/tailuge/billiards" target="_blank">tailuge/billiards</a> 开源。',
  "斯诺克满分杆，何时到来？",
  '试试斯诺克和三库开伦的<a href="./exam/">测验</a>。',
]
const ziBlock = `,Zi=[${zhMotd.map((s) => JSON.stringify(s)).join(",")}]`
const motdNeedle = '],Ui=n=>n==="ko"?Ri:Mi'
if (source.includes('Ui=n=>n==="ko"?Ri:n==="zh"?Zi:Mi')) {
  // already applied
} else if (source.includes(motdNeedle)) {
  source = source.replace(
    motdNeedle,
    `]${ziBlock},Ui=n=>n==="ko"?Ri:n==="zh"?Zi:Mi`
  )
  changed = true
  console.log("[translate-lobby-zh] added Simplified Chinese MOTD array")
} else {
  console.error("[translate-lobby-zh] MOTD insertion point not found")
}

// ---------------------------------------------------------------------------
// 4. Hardcoded English UI text that bypasses g.t(). Each replacement is a
//    unique, context-bearing minified substring so we never touch a JS key,
//    variable name or the translation dictionaries above.
// ---------------------------------------------------------------------------
const uiText = [
  // top bar / navigation
  [">Billiards</a", ">台球</a"],
  ['aria-label="Billiards lobby"', 'aria-label="台球大厅"'],
  [">Arenas</a>", ">竞技场</a>"],
  ['aria-label="Active Arenas"', 'aria-label="进行中的竞技场"'],
  ['aria-label="Online players"', 'aria-label="在线玩家"'],
  [
    ">\n                      Cue\n                    </button>",
    ">\n                      球杆\n                    </button>",
  ],
  [
    ">\n                      Wall\n                    </button>",
    ">\n                      装饰\n                    </button>",
  ],
  ["<th>Wins</th>", "<th>胜场</th>"],
  ["<th>Games</th>", "<th>场次</th>"],
  ["<th>Points</th>", "<th>积分</th>"],
  ["<th>Player</th>", "<th>玩家</th>"],
  ["<th>Name</th>", "<th>名字</th>"],
  ['class="city-col">City</th>', 'class="city-col">城市</th>'],
  [">Score<", ">分数<"],
  [">Usage</a", ">用量</a"],
  [">Contribute</a", ">贡献</a"],
  // states / loading / errors
  ["Connecting to server…", "正在连接服务器…"],
  ["Loading...", "加载中..."],
  ["Loading Arena…", "竞技场加载中…"],
  ["Pairing…", "配对中…"],
  ["Finding an opponent", "正在寻找对手…"],
  ["Could not load scores.", "无法加载分数。"],
  ["Could not load stats.", "无法加载统计。"],
  ["Could not load arenas.", "无法加载竞技场。"],
  ["No active Arenas.", "暂无进行中的竞技场。"],
  ["No final standings available.", "暂无最终排名。"],
  ["No players have joined yet.", "还没有玩家加入。"],
  ["No available opponents", "暂无可用对手"],
  ["No messages yet", "暂无消息"],
  [
    "No other players online yet. Invite a friend!",
    "暂时没有其他玩家在线，快邀请朋友吧！",
  ],
  ["We have moved", "我们已搬迁"],
  ["Play online here", "点此在线游玩"],
  ["Copied!", "已复制！"],
  [
    'window.alert("You must change name, Anonymous is not a valid arena name")',
    'window.alert("请先修改昵称，Anonymous 不是有效的竞技场昵称")',
  ],
  // arena
  ['aria-label="Top three final standings"', 'aria-label="前三名最终排名"'],
  ["Winner: ${", "获胜者：${"],
  ["Arena winner (${", "竞技场获胜者（${"],
  ["Arena trophy - view arena ${", "竞技场奖杯 - 查看竞技场 ${"],
  ["Seconds remaining: ${", "剩余秒数：${"],
  ['Time remaining">', '剩余时间">'],
  ["Joining arena makes you available for pairing", "加入竞技场后即可参与配对"],
  ["Half shot time for DOUBLE points", "出杆时间减半，得分翻倍"],
  // chat / players
  ["Chat with ${", "与 ${"],
  ["Unread message from ${", "未读消息来自 ${"],
  ['aria-label="Message text"', 'aria-label="消息内容"'],
  [">send</button>", ">发送</button>"],
  ['aria-label="toggle chat"', 'aria-label="切换聊天"'],
  // preferences
  ['for="pref-dark-mode">Dark mode<', 'for="pref-dark-mode">深色模式<'],
  ['for="pref-flip-x">Flip X Axis<', 'for="pref-flip-x">翻转 X 轴<'],
  [
    'for="pref-notifications">Enable notifications<',
    'for="pref-notifications">启用通知<',
  ],
  ['for="pref-proxy">Use proxy to connect<', 'for="pref-proxy">使用代理连接<'],
  ['aria-label="Display name"', 'aria-label="显示名称"'],
  ['aria-label="Handicap level"', 'aria-label="让分等级"'],
  [">Quality:", ">画质："],
  // links / map / misc
  ["Download for Android", "下载安卓版"],
  ["Open the reveal gallery", "打开翻图图库"],
  ['title="Map challenge at ${', 'title="地图挑战：${'],
  ['aria-label="Map challenge at ${', 'aria-label="地图挑战：${'],
  ['title="Show ${n.club} on the map"', 'title="在地图上查看 ${n.club}"'],
  [
    'aria-label="Show ${n.club} on the map"',
    'aria-label="在地图上查看 ${n.club}"',
  ],
  ["Seek available opponent", "寻找可用对手"],
  ['aria-label="Place ${', 'aria-label="名次 ${'],
  // arena panel / leaderboard / status (hardcoded English in arena components)
  [
    '${this.expired?"Final standings":"Leaderboard"}',
    '${this.expired?"最终排名":"排行榜"}',
  ],
  ['aria-label="Online" title="Online"', 'aria-label="在线" title="在线"'],
  ['${s?.active===!1?" (left)":""}', '${s?.active===!1?"（已离开）":""}'],
  ["Paired with ${this._pairedName}", "已与 ${this._pairedName} 配对"],
  [
    `                  Status: \${r?"complete":e.status} ·
                  \${e.durationMinutes} minutes · \${e.players.length}
                  participant\${e.players.length===1?"":"s"} ·
                  \${r?"Ended":"Ends"}:`,
    `                  状态：\${r?"已结束":e.status==="active"?"进行中":e.status} ·
                  \${e.durationMinutes} 分钟 · \${e.players.length}
                  位参与者 ·
                  \${r?"结束于":"结束时间"}：`,
  ],
  ['${e?"ended":"ends"}', '${e?"已结束":"结束"}'],
  [
    '${t.creatorName}`:"Arena";this._arenaName=s',
    '${t.creatorName}`:"竞技场";this._arenaName=s',
  ],
  [
    'this._arenaName="Arena no longer available"',
    'this._arenaName="竞技场已不可用"',
  ],
  [
    '<a class="manage-link" href="arena">Manage Arenas ↗</a>',
    '<a class="manage-link" href="arena">管理竞技场 ↗</a>',
  ],
  ['placeholder="message…"', 'placeholder="消息…"'],
  [
    'this._error=e.message||"Unable to load Arena."',
    'this._error=e.message||"无法加载竞技场。"',
  ],
  ["`${e} failed (${s.status})`", "`${e} 失败（${s.status}）`"],
  [
    "this._error=s.message||`Unable to ${e} Arena.`",
    'this._error=s.message||`无法${e==="join"?"加入":e==="leave"?"离开":"操作"}竞技场。`',
  ],
  ["`Unable to load Arena (${s.status})`", "`无法加载竞技场（${s.status}）`"],
  ["`Unable to load Arenas (${e.status})`", "`无法加载竞技场（${e.status}）`"],
  [
    "`Unable to reload Arenas (${e.status})`",
    "`无法重新加载竞技场（${e.status}）`",
  ],
  [
    'this._error=e.message||"Unable to load Arenas."',
    'this._error=e.message||"无法加载竞技场。"',
  ],
  // lobby tables, chat and tooltips
  ["<th>Rule</th>", "<th>规则</th>"],
  ["<th>Match</th>", "<th>对局</th>"],
  ["<th>Ago</th>", "<th>时间</th>"],
  ["<span>Ping</span>", "<span>延迟</span>"],
  [
    '<span class="loading">Loading…</span>',
    '<span class="loading">加载中…</span>',
  ],
  ['placeholder="Message…"', 'placeholder="消息…"'],
  ['aria-label="Send message"', 'aria-label="发送消息"'],
  ['aria-label="Play ${a.label}"', 'aria-label="开始 ${a.label}"'],
  [
    'aria-label="Spectate ${e.userName}\'s game"',
    'aria-label="观战 ${e.userName} 的对局"',
  ],
  ['title="Cue"', 'title="球杆"'],
  ['title="Wall"', 'title="装饰"'],
  [
    ">Download for Mac / Windows / Linux</a",
    ">下载 Mac / Windows / Linux 版</a",
  ],
  ['placeholder="Message…"', 'placeholder="消息…"'],
  [
    'aria-label="${Ee(r)} ${a.name}, ${i} rankings"',
    'aria-label="${Ee(r)} ${a.name}，${i} 排名"',
  ],
  // hourly arena presets (auto-created arenas also live in the lobby bundle)
  ['"Nine Ball Mini Hourly Arena"', '"九号球迷你每小时竞技场"'],
  ['"Eight Ball Mini Hourly Arena"', '"八号球迷你每小时竞技场"'],
  ['"Snooker Mini Hourly Arena"', '"斯诺克迷你每小时竞技场"'],
  ['"Sagu Mini Hourly Arena"', '"四球迷你每小时竞技场"'],
  ['"Sagu Mini Night Arena"', '"四球迷你夜间竞技场"'],
  ['"Sagu Night Arena"', '"四球夜间竞技场"'],
  ['"Unable to load Arenas."', '"无法加载竞技场。"'],
  ["`Unable to load Arenas (${e.status})`", "`无法加载竞技场（${e.status}）`"],
  [
    "`Unable to reload Arenas (${e.status})`",
    "`无法重新加载竞技场（${e.status}）`",
  ],
]

for (const [before, after] of uiText) {
  replaceOnce(before, after, `ui: ${before}`)
}

if (changed) {
  writeFileSync(target, source)
  console.log("[translate-lobby-zh] wrote dist/lobby.js")
} else {
  console.log("[translate-lobby-zh] all translations already applied")
}
