#!/usr/bin/env node
/**
 * Shared Simplified Chinese dictionary for the crossdeployed bundles
 * (@tailuge/messaging). All five bundles (lobby / arena / challenge / map /
 * reveal) ship the same 97-key zh-Hant pack, so translation scripts share one
 * source of truth here rather than duplicating it.
 */

export const zhSimplified = {
  "Play Solo": "单人练习",
  "Play Online": "在线对战",
  "Solo Practice": "单人练习",
  Spectate: "观战",
  "Challenge {name}": "挑战 {name}",
  PLAY: "开始",
  Cancel: "取消",
  Accept: "接受",
  Decline: "拒绝",
  Challenge: "挑战",
  "Challenge from {name}": "{name} 的挑战",
  "Waiting for {name} to accept.": "等待 {name} 接受。",
  "{name} declined.": "{name} 拒绝了。",
  "Accept challenge": "接受挑战",
  "Decline challenge": "拒绝挑战",
  Dismiss: "关闭",
  "Select game type": "选择球类",
  "Select game variant": "选择玩法",
  "Game type": "球类",
  "{game} variant": "{game} 玩法",
  "Table:": "球桌：",
  "Full size": "标准桌",
  Mini: "迷你",
  "Shot time:": "出杆时间：",
  "Rule:": "规则：",
  "Aim:": "瞄准：",
  Free: "自由",
  Assist: "辅助",
  "Free aim": "自由瞄准",
  "Aim assist": "瞄准辅助",
  "Send message": "发送消息",
  Language: "语言",
  "Eight Ball": "八号球",
  "Nine Ball": "九号球",
  Snooker: "斯诺克",
  "Three Cushion": "三库开伦",
  Sagu: "四球",
  Libre: "自由球",
  "Snooker 6r": "斯诺克 6r",
  "3-Cushion 5ft": "三库开伦 5ft",
  "3-Cushion (7)": "三库开伦 (7)",
  "3-Cushion (30)": "三库开伦 (30)",
  "3-Cushion analysis": "三库开伦分析",
  "Sagu Challenge": "四球挑战",
  "Sagu (5)": "四球 (5)",
  "Billiard collections": "台球收藏",
  Speedrun: "极速清台",
  Trickshot: "花式击球",
  Research: "研究",
  Exam: "测验",
  "Reds 3": "红球 3",
  "Reds 6": "红球 6",
  "Reds 10": "红球 10",
  "Reds 15": "红球 15",
  "3 reds": "红球 3",
  "6 reds": "红球 6",
  "10 reds": "红球 10",
  "15 reds": "红球 15",
  "Race to 7": "抢 7 分",
  "Race to 15": "抢 15 分",
  "Race to 25": "抢 25 分",
  "Race to 5": "抢 5 分",
  "Race to 11": "抢 11 分",
  "Use these parameters": "使用这些参数",
  "Click to change name": "点击修改名称",
  "Click to pick a nickname": "点击选择昵称",
  "Customise settings": "自定义设置",
  Settings: "设置",
  Preferences: "偏好设置",
  Graphics: "画质",
  Customise: "自定义",
  Links: "链接",
  "Recent visitors": "最近访客",
  HiScore: "最高分",
  Rankings: "排行榜",
  "Trophy Cabinet": "奖杯柜",
  "Small Table (15)": "小桌 (15)",
  "Small Table (11)": "小桌 (11)",
  "Small Table (5)": "小桌 (5)",
  "Collaboration (15)": "合作模式 (15)",
  "Race to 15 (Free Aim)": "抢 15 分（自由瞄准）",
  "Free Aim (5)": "自由瞄准 (5)",
  "Eight Ball (Free Aim)": "八号球（自由瞄准）",
  "Eight Ball Mini (Free Aim)": "八号球 迷你（自由瞄准）",
  "Nine Ball (Free Aim)": "九号球（自由瞄准）",
  "Nine Ball Mini (Free Aim)": "九号球 迷你（自由瞄准）",
  "6 reds (Free Aim)": "红球 6（自由瞄准）",
  "Traditional (10)": "标准规则 (10)",
  Handicap: "让分",
  Open: "开启",
  Close: "关闭",
  "Close Arena": "关闭竞技场",
  "Join Arena": "加入竞技场",
  "Leave Arena": "离开竞技场",
  Refresh: "刷新",
  Pair: "配对",
  Berserk: "狂战",
}

/** Serialise the dictionary into a minified `zh:{...}` object literal. */
export function serializeZhBlock(dict = zhSimplified) {
  const body = Object.entries(dict)
    .map(([k, v]) => {
      const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)
      return `${key}:${JSON.stringify(v)}`
    })
    .join(",")
  return `zh:{${body}}`
}

/**
 * Find the end index (exclusive) of an object literal's closing brace,
 * skipping over string contents so keys like "Challenge {name}" don't count.
 * `start` must point at the opening `{`.
 */
export function findBlockEnd(src, start) {
  let depth = 0
  let inString = false
  let quote = ""
  let escaped = false
  for (let i = start; i < src.length; i++) {
    const c = src[i]
    if (inString) {
      if (escaped) escaped = false
      else if (c === "\\") escaped = true
      else if (c === quote) inString = false
      continue
    }
    if (c === '"' || c === "'" || c === "`") {
      inString = true
      quote = c
    } else if (c === "{") {
      depth++
    } else if (c === "}") {
      depth--
      if (depth === 0) return i + 1
    }
  }
  return -1
}

/**
 * Replace the bundle's `zh:{...}` dictionary with the Simplified one.
 * Returns { source, changed } and also repairs the outer `ki` object's
 * closing brace if a previous buggy run swallowed it.
 */
export function replaceZhDictionary(source, label = "zh") {
  const zhStart = source.indexOf("zh:{")
  if (zhStart < 0) {
    console.error(`[${label}] could not locate zh dictionary block`)
    return { source, changed: false, error: true }
  }
  const zhBrace = source.indexOf("{", zhStart)
  const zhEnd = findBlockEnd(source, zhBrace)
  if (zhEnd < 0) {
    console.error(`[${label}] could not find end of zh dictionary block`)
    return { source, changed: false, error: true }
  }

  // Repair a bundle whose outer object's closing brace was swallowed.
  const ciIdx = source.indexOf(',Ci="locale"', zhEnd)
  const ctIdx = source.indexOf(',Ct="locale"', zhEnd)
  const afterBraceIsComma = ciIdx >= 0 || ctIdx >= 0
  if (afterBraceIsComma && source[zhEnd] !== "}") {
    source = source.slice(0, zhEnd) + "}" + source.slice(zhEnd)
    console.log(`[${label}] repaired missing outer object brace`)
  }

  const target = serializeZhBlock()
  const zhEnd2 = findBlockEnd(source, source.indexOf("{", zhStart))
  const oldBlock = source.slice(zhStart, zhEnd2)
  if (oldBlock !== target) {
    source = source.slice(0, zhStart) + target + source.slice(zhEnd2)
    console.log(`[${label}] replaced zh dictionary with Simplified Chinese`)
    return { source, changed: true }
  }
  return { source, changed: false }
}
