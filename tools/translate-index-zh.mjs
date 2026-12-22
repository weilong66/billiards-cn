#!/usr/bin/env node
/**
 * Translate the remaining visible text on dist/index.html (the three-cushion
 * analysis game home page) into Simplified Chinese. The "用你的语言玩台球"
 * showcase used to contain Korean/Japanese/Traditional Chinese and other
 * language copy; those entries are now Chinese while their links still point
 * to the original language pages. Proper nouns, URLs and the SEO keyword list
 * are intentionally left untouched. Idempotent.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const target = fileURLToPath(new URL("../dist/index.html", import.meta.url))
let source = readFileSync(target, "utf8")
let changed = false

function replaceBlock(before, after, label) {
  if (source.includes(after)) return
  if (!source.includes(before)) {
    console.error(`[translate-index-zh] ${label}: pattern not found`)
    return
  }
  source = source.split(before).join(after)
  changed = true
  console.log(`[translate-index-zh] ${label}`)
}

replaceBlock(
  `              <li lang="ko">
                <h3>무료 온라인 당구 게임</h3>
                <p>
                  설치나 회원가입 없이 바로 즐길 수 있는 무료 온라인 당구
                  게임입니다. 3쿠션, 사구(4구), 포켓볼, 스누커 등 다양한 당구
                  게임을 브라우저에서 친구들과 함께 플레이하거나 혼자 연습할 수
                  있습니다.
                </p>
                <p>
                  실제 당구처럼 물리 법칙을 적용한 무료 당구 시뮬레이터로, 언제
                  어디서나 온라인으로 당구를 즐겨보세요.
                </p>
                <p>
                  <a href="./korean">한국어 당구 게임 자세히 보기 →</a>
                </p>
                <p>
                  <a href="https://blog.naver.com/jasuil/224416229214"
                    >네이버 블로그</a
                  >,
                  <a href="https://news11213.tistory.com/1">티스토리 블로그</a>.
                </p>
                <p>
                  이 무료 사이트가 더 많은 당구인들에게 알려질 수 있도록
                  도와주세요. 마음씨 좋은 분이 계시다면
                  <a href="https://cafe.naver.com/3cushion">네이버 3쿠션 카페</a
                  >에 이 게임을 소개해 주시면 정말 감사하겠습니다. 당구를
                  사랑하는 여러분,
                  <a href="https://cafe.naver.com/8440566">네이버 당구 카페</a
                  >에도 이 무료 온라인 당구 게임을 널리 알려 주세요. 함께
                  플레이하는 사람이 한 명씩 늘어날 때마다 이 프로젝트도 조금씩
                  더 발전합니다.
                </p>
              </li>`,
  `              <li lang="zh">
                <h3>免费在线台球游戏</h3>
                <p>
                  无需下载安装或注册账号，打开浏览器就能免费玩台球。三库开仑、四球、花式撞球、斯诺克等多种玩法，既能和好友在线对战，也能独自练习。
                </p>
                <p>
                  这是一款采用真实物理法则的免费台球模拟器，随时随地都能在线畅玩。
                </p>
                <p>
                  <a href="./korean">查看韩语台球游戏介绍 →</a>
                </p>
                <p>
                  <a href="https://blog.naver.com/jasuil/224416229214">Naver 博客</a>、<a
                    href="https://news11213.tistory.com/1"
                    >Tistory 博客</a
                  >。
                </p>
                <p>
                  请帮助这个免费网站被更多台球爱好者看到。如果你愿意，欢迎在
                  <a href="https://cafe.naver.com/3cushion">Naver 三库开仑社区</a>
                  介绍这款游戏，我们将非常感激。热爱台球的朋友，也请在
                  <a href="https://cafe.naver.com/8440566">Naver 台球社区</a>
                  分享这个免费在线台球游戏。每多一位一起玩的人，这个项目就会进步一点。
                </p>
              </li>`,
  "韩语介绍块"
)

replaceBlock(
  `              <li>
                <a href="./japanese" lang="ja"
                  >無料ビリヤードゲーム・オンラインビリヤード</a
                >
                —
                ブラウザで無料のビリヤードゲームをプレイ。3クッション（スリークッション）や
                9ボールなどを、ダウンロード・会員登録なしで楽しめます。
                <a
                  href="https://ameblo.jp/tailuge/entry-12981511558.html"
                  lang="ja"
                  >日本でのビリヤードの思い出</a
                >
                もご覧ください。
              </li>`,
  `              <li>
                <a href="./japanese" lang="zh">免费台球游戏・在线台球</a> —
                在浏览器里免费玩台球。三库开仑（三颗星）、9 球等玩法，无需下载或注册即可畅玩。
                <a
                  href="https://ameblo.jp/tailuge/entry-12981511558.html"
                  lang="zh"
                  >我在日本的台球回忆</a
                >，也欢迎阅读。
              </li>`,
  "日语介绍块"
)

replaceBlock(
  `              <li>
                <a href="./chinese" lang="zh">免費線上斯諾克</a> —
                免安裝、免註冊，手機也能玩。
              </li>`,
  `              <li>
                <a href="./chinese" lang="zh">免费在线斯诺克</a> —
                免安装、免注册，手机也能玩。
              </li>`,
  "繁体中文介绍块"
)

replaceBlock(
  `              <li>
                <a href="./turkish" lang="tr">Ücretsiz online bilardo</a> — 3
                bant karambol, gerçekçi fizik, kayıt gerekmez.
              </li>`,
  `              <li>
                <a href="./turkish" lang="zh">免费在线台球</a> —
                三库开仑、真实物理，无需注册。
              </li>`,
  "土耳其语介绍块"
)

replaceBlock(
  `              <li>
                <a href="./german" lang="de">Kostenloses 3-Band-Billard</a>
                — ohne Download und Anmeldung im Browser.
              </li>`,
  `              <li>
                <a href="./german" lang="zh">免费三库开仑台球</a> —
                无需下载或注册，打开浏览器就能玩。
              </li>`,
  "德语介绍块"
)

replaceBlock(
  `              <li>
                <a href="./spanish" lang="es">Billar a tres bandas gratis</a>
                — sin descargas ni registro, también en el móvil.
              </li>`,
  `              <li>
                <a href="./spanish" lang="zh">免费三库开仑</a> —
                无需下载或注册，手机也能玩。
              </li>`,
  "西班牙语介绍块"
)

replaceBlock(
  `              <li>
                <a href="./dutch" lang="nl">Online driebanden spelen</a> —
                gratis carambole in je browser.
              </li>`,
  `              <li>
                <a href="./dutch" lang="zh">在线三库开仑</a> —
                在浏览器里免费玩开仑台球。
              </li>`,
  "荷兰语介绍块"
)

replaceBlock(
  `              <li>
                <a href="./vietnamese" lang="vi">Game bi-a 3 băng</a> — miễn
                phí, không cần cài đặt hay đăng ký.
              </li>`,
  `              <li>
                <a href="./vietnamese" lang="zh">三库开伦游戏</a> —
                免费，无需安装或注册。
              </li>`,
  "越南语介绍块"
)

replaceBlock(
  `              <li lang="fr">
                Entraînez-vous au libre avec
                <a href="./exam/libre">l'examen</a>.
              </li>`,
  `              <li lang="zh">
                用自由开仑练习，并参加<a href="./exam/libre">测验</a>。
              </li>`,
  "法语介绍块"
)

// 关键词段落保留日文、韩文、越南文等检索词：它们服务于 SEO，不属于界面文案。

if (changed) {
  writeFileSync(target, source)
  console.log("[translate-index-zh] wrote dist/index.html")
} else {
  console.log("[translate-index-zh] all translations already applied")
}
