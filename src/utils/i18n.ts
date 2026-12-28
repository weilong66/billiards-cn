/**
 * Minimal i18n for player-facing strings.
 *
 * English is the key: `t("Hit")` returns "Hit" when no translation exists, so a
 * missing entry degrades to readable English rather than a blank control. Only
 * non-English locales are stored, which keeps English from drifting out of sync
 * with the source strings it is keyed by.
 *
 * Locale selection order: `?locale=` query param (for testing and for sharing a
 * link in a given language), then the browser's preferred languages, then
 * Chinese. Chinese is the shipped default, so a visitor whose browser asks for
 * a language we do not carry (French, German, ...) reads Simplified Chinese
 * rather than English; an English-language browser still reads the English
 * source strings, and `?locale=en` forces them for everyone else.
 *
 * Chinese ships as a Simplified (`zh-Hans`) dictionary, the form used on the
 * mainland, and every `zh-*` tag (zh-CN, zh-TW, zh-HK, zh-Hans, zh-Hant)
 * matches on the language subtag alone. `zh-Hans` is advertised to the document
 * so the browser resolves Han-unified glyphs to Simplified forms instead of
 * guessing from the region.
 *
 * Japanese and Turkish use the billiards vocabulary players there actually
 * say, so loanwords stay loanwords: `ファウル`, `ボールインハンド`, `ブレイク`,
 * `リプレイ` in Japanese; `faul`, `seri` (a run of scoring) and `elde top`
 * (ball in hand) in Turkish. Labels stay short rather than literal.
 */

export const LOCALES = ["zh", "ko", "ja", "tr"] as const

export type Locale = (typeof LOCALES)[number]

/** Simplest locale we carry; also the fallback when the browser asks for a
 * language the game does not ship. */
const DEFAULT_LOCALE: Locale = "zh"

const translations: Record<Locale, Record<string, string>> = {
  // Simplified Chinese, in the vocabulary Chinese players use: 母球 (cue ball),
  // 自由球 (ball in hand), 击球 (stroke), 单杆 (a run/break), 走位 (position).
  zh: {
    Hit: "击球",
    // One phrase, so no line break: the button keeps its short label.
    "Place\nBall": "摆母球",
    "Back to Lobby": "返回大厅",
    "Return to lobby to chat": "返回大厅聊天",
    "Back to Arena": "返回赛场",
    "Update map": "更新地图",
    // Arena upload in flight: the button is inert until the result is sent.
    "Uploading result…": "正在上传结果…",
    "New Game": "再来一局",
    Replay: "回放",
    Rematch: "再战",
    "Ball in hand": "自由球",
    // Bot-mode info badge: the player breaks first.
    "You first": "你先开球",
    "Race to: {score}": "抢 {score} 分",
    FOUL: "犯规",
    "YOU WON": "你赢了",
    "YOU LOST": "你输了",
    "GAME OVER": "比赛结束",
    "Concede Game": "认输",
    "Replay Complete": "回放结束",
    "Waiting for opponent to join": "等待对手加入",
    Concede: "认输",
    "Play on": "继续比赛",
    "Declare win": "宣告胜利",
    "Continue break": "继续击球",
    "Update Deck": "更换牌组",
    "Share replay link": "分享回放链接",
    share: "分享",
    upload: "上传",
    "Break : {score}": "单杆：{score}",
    "Open high break {score}": "查看最高单杆 {score}",
    "Accept challenge": "接受挑战",
    // HUD and scoreboard labels.
    Break: "单杆",
    "Break: {score}": "单杆：{score}",
    Shot: "击球",
    "{count} pot": "{count} 球入袋",
    "{count} pots": "{count} 球入袋",
    "break({score})": "单杆({score})",
    "Whole Game": "整局回放",
    "hi score": "最高单杆",
    "Player 1": "玩家 1",
    "Player 2": "玩家 2",
    "Online:": "在线：",
    "Score: {score}": "得分：{score}",
    "Score: {score} (Avg: {avg} - {innings} inn)":
      "得分：{score}（平均 {avg}，{innings} 杆）",
    "{name}: {score} (Avg: {avg} - {innings} inn)":
      "{name}：{score}（平均 {avg}，{innings} 杆）",
    // Banner bodies.
    "System error": "系统错误",
    "please return to lobby": "请返回大厅",
    "Playing vs 🦞 {name}": "对战 🦞 {name}",
    "Target Reached": "已达目标分",
    "Declare win or continue break": "可宣告胜利，或继续击球",
    "Black respotted": "黑球重摆",
    "Scores level — ball in hand from the D": "比分相同，D 区内自由球",
    "Foul ({points} points)": "犯规（罚 {points} 分）",
    "Cue ball potted": "母球落袋",
    "No ball hit": "未碰到任何球",
    "Wrong ball hit first": "先碰到了不该碰的球",
    "No cushion after contact": "碰球后没有球碰库",
    "8-ball pocketed on foul": "犯规时 8 号球落袋",
    "Hitting the 8-ball first is a foul": "先碰 8 号球即为犯规",
    "Wrong group hit first": "先碰到了对方的花色",
    "Must hit 8-ball first": "必须先碰 8 号球",
    "White potted": "白球落袋",
    "Hit red instead of colour": "该打彩球却先碰到红球",
    "Red potted instead of colour": "该打彩球却打进红球",
    "Foul: Contacted the opponent's cue ball!": "犯规：碰到了对手的母球！",
    "Foul: No ball hit": "犯规：未碰到任何球",
    "Lostber 🦞": "被 🦞 打败",
    "You conceded": "你已认输",
    "opponent conceded": "对手认输",
    "game will end": "本局将结束",
    "opponent will win": "对手将获胜",
    // Practice table controls.
    "Place Balls": "摆球",
    Retry: "重试",
    "Switch Ball": "换母球",
    Preview: "预演",
    "Hide Preview": "关闭预演",
    "Shot Analysis": "击球分析",
  },
  ko: {
    // Button labels are short by design. "Hit" is the shooting action; "Place
    // Ball" keeps the newline so the button still breaks across two lines.
    Hit: "공치기",
    "Place\nBall": "공놓기",
    // Notification dialog buttons and title headings. Dialog bodies (the
    // subtext) still stay in the source language. Where a label reads
    // naturally with a different word order, `{name}` placeholders keep the
    // English source grammatical while the translation stays native.
    "Back to Lobby": "로비로 돌아가기",
    "Return to lobby to chat": "채팅하려면 로비로 돌아가기",
    "Back to Arena": "아레나로 돌아가기",
    // Arena upload in flight: the button is inert until the result is sent.
    "Uploading result…": "결과 업로드 중…",
    "New Game": "새 게임",
    Replay: "다시보기",
    Rematch: "재대결",
    // Foul badge: the opponent may place the cue ball anywhere before the
    // next shot. "자유구" is the established Korean billiards term.
    "Ball in hand": "자유구",
    // Bot-mode info badge: the player breaks/shoots first (선공 vs 선후공).
    "You first": "선공",
    // Points-race length (three-cushion/sagu): first to reach {score} points
    // wins, written in the Korean "선취 N점" style.
    "Race to: {score}": "선취 {score}점",
    // Notification titles (dialog headings). "파울" is the term Korean
    // billiards players actually use for a foul; "경기" (match) reads better
    // than "게임" for these headings.
    FOUL: "파울",
    "YOU WON": "승리",
    "YOU LOST": "패배",
    "GAME OVER": "경기 종료",
    "Concede Game": "경기 기권",
    "Replay Complete": "다시보기 완료",
    "Waiting for opponent to join": "상대 입장 대기 중",
    // Concede confirmation.
    Concede: "기권",
    "Play on": "계속하기",
    // Three-cushion break prompt: stop and take the win, or carry the run on.
    "Declare win": "승리 선언",
    "Continue break": "이어서 치기",
    // Reveal (card game) game over.
    "Update Deck": "덱 바꾸기",
    // Banner controls.
    "Share replay link": "리플레이 링크 공유",
    share: "공유",
    upload: "업로드",
    "Break : {score}": "브레이크: {score}",
    "Open high break {score}": "하이브레이크 {score} 보기",
    // Caption under the crossed swords in the lobby chip that tells an incoming
    // challenger to accept.
    "Accept challenge": "도전 수락",
  },
  ja: {
    Hit: "撞く",
    // Japanese labels read as one phrase, so no line break (as in zh).
    "Place\nBall": "ボールを置く",
    "Back to Lobby": "ロビーに戻る",
    "Return to lobby to chat": "ロビーに戻ってチャット",
    "Back to Arena": "アリーナに戻る",
    "Uploading result…": "結果をアップロード中…",
    "New Game": "新しいゲーム",
    Replay: "リプレイ",
    // 再戦 is the familiar gaming word; リマッチ reads as a transliteration.
    Rematch: "再戦",
    // Established pool loanword; フリーボール is also heard.
    "Ball in hand": "ボールインハンド",
    "You first": "あなたが先攻",
    "Race to: {score}": "先取 {score} 点",
    FOUL: "ファウル",
    "YOU WON": "勝利",
    "YOU LOST": "敗北",
    "GAME OVER": "ゲーム終了",
    "Concede Game": "試合を棄権",
    "Replay Complete": "リプレイ完了",
    // 対戦相手 rather than 相手 in a full sentence.
    "Waiting for opponent to join": "対戦相手の参加を待っています",
    Concede: "棄権",
    "Play on": "続ける",
    "Declare win": "勝利を宣言",
    "Continue break": "ブレイクを続ける",
    "Update Deck": "デッキを更新",
    "Share replay link": "リプレイリンクを共有",
    share: "共有",
    upload: "アップロード",
    "Break : {score}": "ブレイク：{score}",
    "Open high break {score}": "最高ブレイク {score} を見る",
    "Accept challenge": "挑戦を受ける",
  },
  // Turkish billiards usage: faul (foul), seri (a run/break), elde top (ball in
  // hand). "Vur" is the short action verb; "vuruş" is the noun for a stroke and
  // reads too long on a button.
  tr: {
    Hit: "Vur",
    "Place\nBall": "Topu yerleştir",
    "Back to Lobby": "Lobiye dön",
    "Return to lobby to chat": "Sohbet için lobiye dön",
    "Back to Arena": "Arenaya dön",
    "Uploading result…": "Sonuç yükleniyor…",
    "New Game": "Yeni oyun",
    Replay: "Tekrar izle",
    Rematch: "Rövanş",
    "Ball in hand": "Elde top",
    // Conversational on purpose, which suits an online game badge.
    "You first": "Sen başla",
    "Race to: {score}": "Hedef: {score}",
    FOUL: "FAUL",
    "YOU WON": "KAZANDIN",
    "YOU LOST": "KAYBETTİN",
    "GAME OVER": "OYUN BİTTİ",
    "Concede Game": "Oyundan çekil",
    "Replay Complete": "Tekrar izleme tamamlandı",
    "Waiting for opponent to join": "Rakibin katılması bekleniyor",
    Concede: "Pes et",
    "Play on": "Devam et",
    "Declare win": "Galibiyeti ilan et",
    "Continue break": "Seriye devam et",
    "Update Deck": "Desteyi güncelle",
    "Share replay link": "Tekrar izleme bağlantısını paylaş",
    share: "Paylaş",
    upload: "Yükle",
    "Break : {score}": "Seri: {score}",
    "Open high break {score}": "En yüksek seriyi gör: {score}",
    "Accept challenge": "Meydan okumayı kabul et",
  },
}

// Document language, when the locale code alone is too coarse for the browser
// to pick the right script: `zh` is Simplified here, so advertise `zh-Hans`.
const HTML_LANG: Partial<Record<Locale, string>> = { zh: "zh-Hans" }

function fromTag(tag: string | undefined | null): Locale | undefined {
  if (!tag) return undefined
  const language = tag.toLowerCase().split("-")[0]
  return LOCALES.find((locale) => locale === language)
}

function fromBrowser(): Locale | undefined {
  const tags = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]
  for (const tag of tags) {
    const locale = fromTag(tag)
    if (locale) return locale
  }
  return undefined
}

/** True when the browser asks for English, which needs no dictionary. */
function browserPrefersEnglish(): boolean {
  const tags = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]
  return tags.some((tag) => tag?.toLowerCase().split("-")[0] === "en")
}

let resolved: Locale | undefined

/**
 * Current locale; undefined while English is in use.
 *
 * An unresolved locale is re-checked on every call: English is represented by
 * `undefined`, so a page that lands on `?locale=` before the query settles (or
 * a test that swaps the URL) is still read correctly. Only a resolved locale is
 * memoised.
 */
export function currentLocale(): Locale | undefined {
  if (resolved === undefined) {
    const requested = new URLSearchParams(location.search).get("locale")
    // An explicit ?locale= is authoritative: one we do not ship resolves to
    // English rather than silently falling back to the browser language, which
    // would make the result depend on the visitor's OS. `?locale=en` is the
    // documented way to read the English source strings.
    if (requested) {
      resolved = fromTag(requested)
    } else {
      resolved =
        fromBrowser() ?? (browserPrefersEnglish() ? undefined : DEFAULT_LOCALE)
    }
  }
  return resolved
}

/**
 * Translate an English source string, falling back to the string itself.
 * Optional `params` fill `{name}` placeholders (e.g. a score).
 */
export function t(
  key: string,
  params?: Record<string, string | number>
): string {
  const locale = currentLocale()
  const template = (locale && translations[locale]?.[key]) || key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    name in params ? String(params[name]) : match
  )
}

/**
 * Sentences that carry a score or a name. A banner body is built locally but
 * also broadcast to the opponent, so it travels as an English source string
 * with its values already filled in ("Foul (4 points)"); these patterns map
 * such a string back onto its template so it can be translated for the reader.
 * Longer shapes come first so "Score: 12 (Avg: 1.5 - 8 inns)" is not taken for
 * the bare "Score: 12" form.
 */
const PATTERNS: { re: RegExp; key: string; names: string[] }[] = [
  {
    re: /^Foul \((\d+) points?\)$/,
    key: "Foul ({points} points)",
    names: ["points"],
  },
  {
    re: /^(.+): (-?[\d.]+) \(Avg: ([\d.]+) - (\d+) inns?\)$/,
    key: "{name}: {score} (Avg: {avg} - {innings} inn)",
    names: ["name", "score", "avg", "innings"],
  },
  {
    re: /^Score: (-?[\d.]+) \(Avg: ([\d.]+) - (\d+) inns?\)$/,
    key: "Score: {score} (Avg: {avg} - {innings} inn)",
    names: ["score", "avg", "innings"],
  },
  { re: /^Score: (-?[\d.]+)$/, key: "Score: {score}", names: ["score"] },
  {
    re: /^Playing vs 🦞 (.+)$/,
    key: "Playing vs 🦞 {name}",
    names: ["name"],
  },
]

/** Translate banner text, parametric sentences included. */
export function localize(text: string): string {
  for (const { re, key, names } of PATTERNS) {
    const match = re.exec(text)
    if (!match) continue
    const params: Record<string, string> = {}
    names.forEach((name, index) => {
      params[name] = match[index + 1]
    })
    return t(key, params)
  }
  return t(text)
}

if (typeof document !== "undefined") {
  const locale = currentLocale()
  document.documentElement.lang = locale ? (HTML_LANG[locale] ?? locale) : "en"
}
