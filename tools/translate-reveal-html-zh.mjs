#!/usr/bin/env node
/**
 * Translate the reveal page's own copy into Simplified Chinese: document
 * metadata, the visible section labels, the footer and the deck headings.
 *
 * The six language tabs under the grid are an intentional multi-language
 * showcase — their prose (including the already-Chinese panel) is left alone.
 * Idempotent: run from `yarn patch:lobby`.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const target = fileURLToPath(new URL("../dist/reveal/index.html", import.meta.url))
let source = readFileSync(target, "utf8")
let changed = false

function replace(before, after) {
  if (source.includes(after)) return
  if (!source.includes(before)) {
    console.error(`[translate-reveal-html] pattern not found: ${before}`)
    return
  }
  source = source.split(before).join(after)
  changed = true
}

const description =
  "打台球揭开隐藏图片。进球即可逐步显现照片，收集完整牌组。免费在线台球翻牌收集游戏。"
const title = "K-Pot Idol — 打台球翻牌，收集图片卡牌"
const imageAlt = "K-Pot Idol 台球翻牌游戏：打台球揭开卡牌，收集牌组"

replace('<html lang="en">', '<html lang="zh-CN">')
replace(`<title>K-Pot Idol — Play Pool to Reveal Cards and Collect the Deck</title>`, `<title>${title}</title>`)
replace(
  'content="Play pool to reveal hidden cards. Pot balls to uncover each picture, then collect the full deck. Free online pool card-collecting game."',
  `content="${description}"`
)
replace(
  'content="K-Pot Idol — Play Pool to Reveal Cards and Collect the Deck"',
  `content="${title}"`
)
replace(
  'content="K-Pot Idol pool card-reveal game: play pool, uncover cards, collect the deck"',
  `content="${imageAlt}"`
)
replace(
  '"description": "Free online pool card-reveal game. Play pool to uncover hidden cards, then collect the full deck."',
  `"description": "免费在线台球翻牌游戏。打台球揭开隐藏卡牌，收集完整牌组。"`
)
replace(
  "<h1 hidden>K-Pot Idol — billiards picture-reveal game</h1>",
  "<h1 hidden>K-Pot Idol — 台球翻牌识图游戏</h1>"
)
replace('aria-label="How to play and FAQ"', 'aria-label="玩法与常见问题"')
replace('aria-label="Language"', 'aria-label="语言"')

// Show the Chinese prose tab by default.
replace('id="seo-lang-en"\n        checked\n      />', 'id="seo-lang-en"\n      />')
replace('id="seo-lang-zh"\n      />', 'id="seo-lang-zh"\n        checked\n      />')

replace('aria-label="Billiards pages"', 'aria-label="台球页面"')
replace(
  `          Images from
          <a href="https://commons.wikimedia.org/">Wikimedia Commons</a> and
          linked Wikipedia pages, individually attributed.`,
  `          图片来自
          <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>
          及链接的维基百科页面，均已单独署名。`
)
replace("<h2>Play</h2>", "<h2>开始游戏</h2>")
replace(
  "              make a break and share replay link with friends",
  "              开球并把回放链接分享给朋友"
)
replace(
  `              the ultimate test of physics and player (average on both counts).
              You need the`,
  `              对物理与玩家的终极考验（两者平均水平都如此）。你需要`
)
replace("              Korean four-ball carom game.", "              韩式四球开伦游戏。")
replace("              we await the first 147.", "              我们期待第一个满分杆 147。")
replace("              try it in Hi-Res mode!", "              试试高分辨率模式！")
replace("              Play vs the", "              挑战")
replace("              and", "              和")
replace("                >Multiplayer online pool lobby</a", "                >在线多人台球大厅</a")
replace("<h2>Features</h2>", "<h2>功能特性</h2>")
replace(
  "<li>Backspin, sidespin and cushion bounces well modeled.</li>",
  "<li>精确模拟了缩杆、塞球和库边反弹。</li>"
)
replace("<li>Record and playback breaks.</li>", "<li>录制并回放单杆击球。</li>")
replace(
  "<li>Two player online mode with nchan nginx server.</li>",
  "<li>基于 nchan nginx 服务器的双人在线模式。</li>"
)
replace(
  "<li>Nine ball, snooker, three cushion and Sagu billiards rules.</li>",
  "<li>支持九号球、斯诺克、三库开伦和四球规则。</li>"
)
replace(
  `              Presentation using WebGL in any modern browser on mobile, linux,
              mac or windows.`,
  `              通过 WebGL 在手机、Linux、Mac 或 Windows 的
              任意现代浏览器中呈现。`
)

// Deck headings, kept in step with the labels in reveal.js.
replace("<h2>K-idols</h2>", "<h2>韩国爱豆</h2>")
replace("<h2>Taipei</h2>", "<h2>台北</h2>")
replace("<h2>SuperCars</h2>", "<h2>超跑</h2>")
replace("<h2>Star Wars</h2>", "<h2>星球大战</h2>")
replace("<h2>Pokemon</h2>", "<h2>宝可梦</h2>")
replace("<h2>アニメ</h2>", "<h2>动漫</h2>")
replace("<h2>야식 대잔치</h2>", "<h2>夜宵盛宴</h2>")
replace("<h2>Stars</h2>", "<h2>明星</h2>")

replace("<h2>Play Billiards in Your Language</h2>", "<h2>用你的语言玩台球</h2>")
replace("<h2>Mentions</h2>", "<h2>媒体报道</h2>")
replace(
  `>免費線上斯諾克</a> —
              免安裝、免註冊，手機也能玩。`,
  `>免费线上斯诺克</a> —
              免安装、免注册，手机也能玩。`
)

replace(">Nine ball</a", ">九号球</a")
replace(">Three cushion billiards</a", ">三库开伦</a")
replace(">beginner mode</a", ">新手模式</a")
replace(">Sagu</a", ">四球</a")
replace(">Snooker</a", ">斯诺克</a")
replace(">8-Ball</a", ">八号球</a")

if (changed) {
  writeFileSync(target, source)
  console.log("[translate-reveal-html] wrote dist/reveal/index.html")
} else {
  console.log("[translate-reveal-html] all translations already applied")
}
