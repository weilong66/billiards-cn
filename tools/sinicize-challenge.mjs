#!/usr/bin/env node
/**
 * Sinicize the /challenge "four-ball food exploration" page.
 *
 * - Replaces the 32 Korean dishes with Chinese dishes (names, descriptions,
 *   emoji, local images, Chinese Wikipedia links, image credits) by rebuilding
 *   the whole <ul id="kfood-data"> block from challenge-cn-dishes.mjs +
 *   challenge-cn-images.json.
 * - Translates all Korean UI copy (title/meta/JSON-LD/body/buttons/aria-labels)
 *   to Simplified Chinese via exact string mappings.
 * - Translates the escaped Korean runtime strings in challenge.js.
 *
 * Idempotent: safe to re-run. Generated after `patch:lobby` translations.
 * Requires the local images in dist/challenge/images/ (see
 * fetch-challenge-images.mjs).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dishes } from "./challenge-cn-dishes.mjs"

const HTML = fileURLToPath(
  new URL("../dist/challenge/index.html", import.meta.url)
)
const JS = fileURLToPath(
  new URL("../dist/challenge/challenge.js", import.meta.url)
)
const MANIFEST = fileURLToPath(
  new URL("./challenge-cn-images.json", import.meta.url)
)

const images = JSON.parse(readFileSync(MANIFEST, "utf8"))
if (images.length !== dishes.length || images.some((x) => !x || !x.local)) {
  console.error(
    "[sinicize-challenge] image manifest incomplete; run fetch-challenge-images.mjs first"
  )
  process.exit(1)
}
for (const x of images) {
  const p = fileURLToPath(
    new URL(`../dist/challenge/${x.local}`, import.meta.url)
  )
  if (!existsSync(p)) {
    console.error(`[sinicize-challenge] missing local image: ${x.local}`)
    process.exit(1)
  }
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}

// ---------- 1. rebuild the dish list ----------
function buildFoodList() {
  const items = dishes.map((dish, i) => {
    const img = images[i]
    const wiki = `https://zh.wikipedia.org/wiki/${encodeURIComponent(dish.name)}`
    const licenseUrl = licenseLink(img.license)
    const author = esc(img.author || "Wikimedia Commons")
    return `            <li>
              <a
                href="${wiki}"
                data-emoji="${esc(dish.emoji)}"
                data-desc="${esc(dish.desc)}"
                data-image="${esc(img.local)}"
                data-bytes="0"
                data-views="0"
                data-rating="0"
                data-created="2026-12-22"
                data-image-license="${esc(img.license || "See source")}"
                data-image-license-url="${esc(licenseUrl)}"
                data-image-author="${author}"
                data-image-page="${esc(img.page || "")}"
                >${esc(dish.name)}</a
              >
            </li>`
  })
  return `          <ul id="kfood-data">\n${items.join("\n")}\n          </ul>`
}

function licenseLink(license = "") {
  const l = license.toLowerCase()
  if (l.includes("cc0") || l.includes("public domain") || l.includes("pd"))
    return "https://creativecommons.org/publicdomain/zero/1.0/"
  if (l.includes("by-sa"))
    return "https://creativecommons.org/licenses/by-sa/4.0/"
  if (l.includes("by")) return "https://creativecommons.org/licenses/by/4.0/"
  if (l.includes("gfdl")) return "https://www.gnu.org/licenses/fdl-1.2.html"
  return "https://commons.wikimedia.org/wiki/Commons:Licensing"
}

let html = readFileSync(HTML, "utf8")
const listStart = html.indexOf('          <ul id="kfood-data">')
const listEndMark = "\n          </ul>"
const listEnd = listEndMark && html.indexOf(listEndMark, listStart)
if (listStart < 0 || listEnd < 0) {
  console.error("[sinicize-challenge] could not locate kfood-data block")
  process.exit(1)
}
const oldList = html.slice(listStart, listEnd + listEndMark.length)
const newList = buildFoodList()
if (oldList !== newList) {
  html =
    html.slice(0, listStart) +
    newList +
    html.slice(listEnd + listEndMark.length)
  console.log("[sinicize-challenge] rebuilt 32-dish list")
} else {
  console.log("[sinicize-challenge] dish list already sinicized")
}

// ---------- 2. translate UI copy ----------
// Each entry: [koreanText, chineseText]. Multi-line paragraphs are matched as
// whole blocks so Chinese stays grammatical. `scope` optionally limits a short
// key to one occurrence context.
const T = (ko, zh) => [ko, zh]
const uiMap = [
  // meta title / description / keywords / og / twitter (shared strings first)
  T("한국 음식 탐험｜사구(4구) 당구 게임 챌린지", "中华美食探索｜四球台球闯关"),
  T(
    "사구 한 브레이크로 한국 음식 메뉴를 하나씩 열어보세요. 라면부터 닭발까지 32가지, 점수를 높일수록 새로운 메뉴가 열립니다.",
    "四球开伦一杆刷高分，逐道解锁中华美食。从葱油饼到佛跳墙共 32 道，得分越高解锁越多新菜。"
  ),
  T(
    "사구 한 브레이크로 높은 점수를 기록하면 한국 음식 메뉴가 하나씩 열리는 무료 미니게임. 라면부터 닭발까지 32가지 메뉴를 모아보세요.",
    "四球开伦一杆刷高分、逐道解锁中华美食的免费小游戏。收集从葱油饼到佛跳墙共 32 道菜。"
  ),
  T(
    "사구, 당구, 미니게임, 한국 음식, 맛집, 메뉴 도감, 라면, 떡볶이, 김치찌개, 삼겹살",
    "四球,台球,小游戏,中华美食,名菜,菜谱图鉴,宫保鸡丁,麻婆豆腐,北京烤鸭,红烧肉"
  ),
  T("한국 음식 탐험 사구 챌린지", "中华美食探索四球挑战"),
  T(
    '"alternateName": ["사구 챌린지", "한국 음식 사구 게임"]',
    '"alternateName": ["四球挑战", "中华美食四球游戏"]'
  ),
  T('"name": "한국 음식 탐험"', '"name": "中华美食探索"'),
  T('"inLanguage": "ko"', '"inLanguage": "zh-CN"'),
  // main heading / intro
  T("<h1>한국 음식 탐험 🍜</h1>", "<h1>中华美食探索 🍜</h1>"),
  T(
    "<p>사구 게임으로 높은 점수를 기록하고 한국의 다양한 음식을 만나보세요!</p>",
    "<p>玩四球刷高分，品尝各式各样的中华美食！</p>"
  ),
  // nickname dialog (whole paragraph)
  T("나만의 닉네임을 만들어 보세요! 😊", "给自己起个昵称吧！😊"),
  T(
    `온라인에서 다른 플레이어와 함께할 때 사용할 이름이에요. 오른쪽 위
        <strong>사용자 배지</strong>를 눌러 닉네임을 정해 주세요. 순위표에도 이
        이름이 표시됩니다.`,
    `这是你在线上与其他玩家同台时使用的名字。点击右上角的
        <strong>用户徽章</strong>即可设置昵称。排行榜上也会显示
        这个名字。`
  ),
  T("확인 · OK", "确定 · OK"),
  // share dialog
  T(
    '<h2 id="share-title" class="name-dialog-title">리플레이 링크</h2>',
    '<h2 id="share-title" class="name-dialog-title">回放链接</h2>'
  ),
  T('aria-label="공유할 리플레이 주소"', 'aria-label="要分享的回放地址"'),
  T(
    `>
          복사
`,
    `>
          复制
`
  ),
  T(
    `>
          닫기
`,
    `>
          关闭
`
  ),
  // dashboard
  T('aria-label="사구 챌린지"', 'aria-label="四球挑战"'),
  T(
    `>한 번의 브레이크에서 최대한 높은 점수를 올려보세요. 점수만큼
              맛있는 음식이 하나씩 해금됩니다!</span`,
    `>在一杆开伦中尽量刷出高分。得分越高，
              就能逐道解锁更多美味！</span`
  ),
  T("▶ 사구 치고 음식 주문하기", "▶ 开打四球，点菜开吃"),
  T(
    '<span class="score-label">현재 점수</span>',
    '<span class="score-label">当前得分</span>'
  ),
  T(
    `실력을 키우고 싶다면
`,
    `想提升球技的话，试试
`
  ),
  T(">사구 트레이닝 코스</a", ">四球训练课程</a"),
  T(`>를 해보세요.`, `>吧。`),
  T("한 판 더 시키기", "再来一局"),
  T("혼자 먹기 아까워요! 🍜 공유하기", "独吃不如共享！🍜 分享"),
  T("로비에서 쉬어가기", "回大厅休息"),
  // food panel (initial placeholder before JS loads)
  T(
    '<h2 id="food-name-kr" class="food-title">라면 (Instant Ramyeon)</h2>',
    `<h2 id="food-name-kr" class="food-title">葱油饼</h2>`
  ),
  T(
    `<p id="food-desc" class="food-desc">
            출출할 때 생각나는 얼큰하고 간편한 한 그릇.
          </p>`,
    `<p id="food-desc" class="food-desc">
            层层酥香、葱香四溢的家常面点。
          </p>`
  ),
  T(
    '<span class="req"><span id="required-score">1</span>점부터</span>',
    '<span class="req"><span id="required-score">1</span>分起</span>'
  ),
  T(
    '<h2 id="side-panel-title" class="side-panel-title">🥢 지금 식사 중</h2>',
    '<h2 id="side-panel-title" class="side-panel-title">🥢 正在品尝</h2>'
  ),
  T('aria-label="메뉴 도감"', 'aria-label="菜谱图鉴"'),
  T(
    '<h2 class="gallery-title">메뉴 도감</h2>',
    '<h2 class="gallery-title">菜谱图鉴</h2>'
  ),
  // guide section — whole paragraphs
  T(
    '<h2 id="guide-title" class="guide-title">사구(4구) 당구 게임 안내</h2>',
    '<h2 id="guide-title" class="guide-title">四球（4球）台球游戏介绍</h2>'
  ),
  T(
    `사구는 수구 두 개와 빨간 공 두 개, 총 네 개의 공으로 즐기는 한국식
          당구입니다. 내 수구로 두 개의 공을 연속해서 맞히면 득점하는
          방식입니다.`,
    `四球是用两颗母球和两颗红球共四颗球进行的台球玩法。
          用自己的母球连续击中另外两颗红球即可得分。`
  ),
  T(
    `한국 음식 탐험은 사구(4구) 당구를 한 번의 브레이크로 즐기는 무료
          미니게임입니다. 시간 제한 없이 계속 도전하고, 공을 맞히지 못하면
          브레이크가 끝납니다. 쿠션을 활용해 다음 득점 기회를 만들고 최대한 높은
          점수에 도전해 보세요.`,
    `中华美食探索是一款在一杆开伦中玩四球台球的免费小游戏。
          没有时间限制，可一直挑战；没能击中球时本杆即告结束。
          利用桌边创造下一次得分机会，挑战尽可能高的分数吧。`
  ),
  T(
    `점수를 쌓을 때마다 라면부터 떡꼬치까지 한국 음식 32가지가 하나씩
          열립니다. 기록은 하이런 뷔페에 올라가 다른 플레이어와 비교할 수
          있습니다.`,
    `每积累一定分数，从葱油饼到佛跳墙共 32 道中华美食就会逐道解锁。
          成绩会登上高分自助榜，可与其他玩家一较高下。`
  ),
  T(
    `설치나 회원 가입 없이 바로 플레이할 수 있습니다. 사구뿐 아니라 3쿠션,
          리브레, 포켓볼, 스누커 등 다양한 무료 당구 게임도 즐겨보세요.`,
    `无需安装或注册即可直接游玩。除四球外，还有三库开伦、
          自由球、花式九球、斯诺克等多种免费台球游戏等你体验。`
  ),
  T(">사구 시험 훈련</a", ">四球测验训练</a"),
  T(">사구 물리 연구와 샷 분석</a", ">四球物理研究与击球分析</a"),
  T(
    '<h3 class="guide-title">함께 즐겨요 ❤️</h3>',
    '<h3 class="guide-title">一起玩吧 ❤️</h3>'
  ),
  T(
    `이 사이트는 당구를 좋아하는 한 개인 개발자가 취미로 만들고 운영하고
          있습니다. 광고나 유료 서비스 없이 누구나 무료로 즐길 수 있도록 만들고
          있어요.`,
    `本站由一位热爱台球的个人开发者出于兴趣制作并运营，
          不含广告或付费服务，人人都能免费畅玩。`
  ),
  T(
    `닉네임을 정하고 온라인에 접속해 다른 사람들과 함께 당구를 즐겨보세요.
          찾아와 함께 당구를 즐겨 주시는 것만으로도 큰 힘이 됩니다.`,
    `设好昵称，连上网络，和大家一起享受台球的乐趣吧。
          你的到来与同乐，就是对我最大的鼓励。`
  ),
  T(
    `친구들과 함께 3쿠션이나 사구 온라인 대결도 즐겨보세요! 누가 가장 높은
          점수를 올려 한국 음식을 가장 푸짐하게 맛볼 수 있을까요? 🍜`,
    `也和朋友一起在线比拼三库开伦或四球吧！看谁分数最高、
          能品尝到最丰盛的中华美食？🍜`
  ),
  T(
    `찾아와 주시고 함께 당구를 즐겨 주셔서 진심으로 감사합니다. 즐거운 당구
          되세요!`,
    `衷心感谢你的到来与同乐。祝玩得开心，球技愉快！`
  ),
  // rail / leaderboard
  T('aria-label="하이런 뷔페"', 'aria-label="高分自助榜"'),
  T(
    '<h2 class="rail-title">하이런 뷔페</h2>',
    '<h2 class="rail-title">高分自助榜</h2>'
  ),
  T(
    '<p id="break-status" class="rail-status">불러오는 중…</p>',
    '<p id="break-status" class="rail-status">加载中…</p>'
  ),
  // site links footer
  T('aria-label="한국 음식 정보"', 'aria-label="中华美食资讯"'),
  T(
    "<summary>한국 음식 32가지 메뉴와 함께 보기</summary>",
    "<summary>查看中华美食 32 道菜</summary>"
  ),
  T(
    `한국 음식 탐험은 4구 당구 게임(사구) 한 브레이크 점수로 한국 음식
            32가지를 하나씩 여는 무료 웹 미니게임입니다. 라면과 떡볶이,
            김치찌개처럼 익숙한 메뉴부터 닭발과 곱창 같은 야식까지 점수를
            높일수록 새로운 메뉴가 열리고, 모은 메뉴는 메뉴 도감에 차곡차곡
            쌓입니다. 설치나 회원 가입 없이 브라우저에서 바로 시작하는 무료
            온라인 당구게임이고, 당구를 처음 접해도 한 번의 브레이크에서
            시작하는 방식이라 금방 익힐 수 있습니다.`,
    `中华美食探索是一款以四球台球一杆得分、逐道解锁中华美食 32 道菜的免费网页小游戏。
            从葱油饼、煎饼果子等街头面点，到北京烤鸭、佛跳墙等宴席大菜，
            得分越高解锁越多新菜，收集到的菜会逐一存入菜谱图鉴。
            无需安装或注册，打开浏览器即可免费游玩。规则简单，
            初次接触台球也能从一杆开伦快速上手。`
  ),
  T("<h2>함께 보기</h2>", "<h2>相关推荐</h2>"),
  T(">무료 온라인 당구 (한국어)</a", ">免费在线台球（中文）</a"),
  T(">사구 시험 훈련</a", ">四球测验训练</a"),
  T(">사구 물리 연구와 샷 분석</a", ">四球物理研究与击球分析</a"),
  T(
    ">인터랙티브 3쿠션 샷 분석과 연습 (티스토리)</a",
    ">交互式三库击球分析与练习（Tistory）</a"
  ),
  T(">네이버 블로그</a", ">Naver 博客</a"),
  T("<h2>야식 대잔치</h2>", "<h2>夜宵盛宴</h2>"),
  T(
    `이미지 출처:
            <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>와
            위키백과 문서, 개별 저작자 표시.`,
    `图片来源：
            <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>与
            维基百科文档，作者分别署名。`
  ),
  // misc aria / links
  T('aria-label="닫기"', 'aria-label="关闭"'),
  T("위키백과 정보 보기", "查看维基百科资料"),
  // developer comments (cosmetic — keep source fully Chinese)
  T("what 사구 is, how this page", "what 四球 is, how this page"),
  T("it would have reached 하이런 뷔페.", "it would have reached 高分榜."),
  T("the footer: 사구 (4구) explained", "the footer: 四球 (4球) explained"),
  T(
    `game — 4구 당구 게임 (4-ball, the same game as 사구) and
               당구게임/당구 게임 — rather than 사구 alone, since 사구 is what`,
    `game — 四球台球游戏 (4-ball, the same game as 四球) and
               台球游戏 — rather than 四球 alone, since 四球 is what`
  ),
]

let changed = 0
for (const [ko, zh] of uiMap) {
  if (!ko) continue
  if (!html.includes(ko)) {
    if (!html.includes(zh))
      console.warn(
        `[sinicize-challenge] html pattern not found: ${JSON.stringify(ko)}`
      )
    continue
  }
  html = html.split(ko).join(zh)
  changed++
}

writeFileSync(HTML, html)
console.log(`[sinicize-challenge] html UI: ${changed} replacements`)

// ---------- 3. translate escaped Korean runtime strings in challenge.js ----------
// Map decoded Korean => Simplified Chinese; we match against the \uXXXX form.
const jsMap = [
  ["온라인", "在线"],
  ["명", "人"],
  [" — 로비 열기", " — 打开大厅"],
  ["혼자 먹지 말고 함께 먹어요!", "独吃不如一起分享！"],
  [
    "아직 기록이 없습니다. 첫 기록을 남겨보세요.",
    "暂无记录，来创下第一个纪录吧。",
  ],
  ["리플레이 보기", "观看回放"],
  ["기록을 불러오지 못했어요.", "加载记录失败。"],
  ["사구 게임", "四球游戏"],
  ["복사", "复制"],
  ["공유 시트를 열지 못했어요", "无法打开分享面板"],
  ["공유를 마치지 못했어요", "分享未完成"],
  ["링크를 복사했어요.", "链接已复制。"],
  ["복사 실패", "复制失败"],
  // Break-over status line and hiscore toasts: hardcoded Korean that every
  // locale sees, unlike the `ko:` language pack earlier in the bundle.
  ["점, 하이런 뷔페에 기록을 올렸어요! ", " 分，成绩已上传到高分自助榜！"],
  [
    "점)에 못 미쳐 기록이 오르지 못했어요.",
    " 分), 未达到入榜名次，成绩没有上传。",
  ],
  ["한 브레이크가 끝났습니다 (", "本次击球结束 ("],
  ["사구 클리어!", "四球清台！"],
  ["현재 점수 ", "当前总分 "],
  ["이번 브레이크 ", "本杆 "],
  ["이번 판 ", "本局 "],
  ["하이런 뷔페 ", "高分自助榜 "],
  ["위(", " 名 ("],
  // Score counter suffix right after an interpolation, e.g. `${e.score}점`.
  // Keep it last so the phrase-level entries above match first.
  ["}점", "} 分"],
]

const enc = (s) =>
  [...s]
    .map((c) => {
      const cp = c.codePointAt(0)
      return cp > 0x7f
        ? "\\u" + cp.toString(16).toUpperCase().padStart(4, "0")
        : c
    })
    .join("")

let js = readFileSync(JS, "utf8")
let jsChanged = 0
for (const [ko, zh] of jsMap) {
  const from = enc(ko)
  const to = enc(zh)
  if (js.includes(from)) {
    js = js.split(from).join(to)
    jsChanged++
  }
}
if (jsChanged) {
  writeFileSync(JS, js)
  console.log(
    `[sinicize-challenge] js runtime strings: ${jsChanged} replacements`
  )
} else {
  console.log(`[sinicize-challenge] js runtime strings already applied`)
}
