#!/usr/bin/env node
/**
 * 32 Chinese dishes for the /challenge "four-ball food exploration" game.
 * Ordered by unlock score, so the menu reads as a steady upgrade:
 * street breakfast & staples → popular street food → Sichuan home cooking →
 * regional classics → festival sweets → banquet finale (Peking duck, hot pot,
 * Buddha Jumps Over the Wall). `search` terms are verified Wikimedia Commons
 * queries that return a real photograph for each dish.
 */
export const dishes = [
  {
    name: "葱油饼",
    emoji: "🥞",
    desc: "层层酥香、葱香四溢的家常面点。",
    search: ["Cong you bing", "Spring onion pancake"],
  },
  {
    name: "煎饼果子",
    emoji: "🌮",
    desc: "薄脆油条一卷，街头经典早餐。",
    search: ["Jianbing guozi", "Jianbing"],
  },
  {
    name: "锅贴",
    emoji: "🥟",
    desc: "煎得金黄、香脆多汁的街头小吃。",
    search: ["Jiaozi close look", "Potstickers"],
  },
  {
    name: "生煎包",
    emoji: "🥟",
    desc: "底部焦脆、汤汁鲜美的上海街头名点。",
    search: ["Shengjian", "Shengjian mantou"],
  },
  {
    name: "水饺",
    emoji: "🥟",
    desc: "皮薄馅足，蘸醋食用，北方过节必备。",
    search: ["Jiaozi", "Chinese dumplings"],
  },
  {
    name: "肉夹馍",
    emoji: "🥙",
    desc: "腊汁肉夹白吉馍，西北名吃。",
    search: ["Roujiamo", "Laotongguan roujiamo"],
  },
  {
    name: "兰州牛肉面",
    emoji: "🍜",
    desc: "一清二白三红四绿，汤头醇厚的西北名面。",
    search: ["Lanzhou Ramen", "Lanzhou beef noodles"],
  },
  {
    name: "担担面",
    emoji: "🍝",
    desc: "芝麻花生酱拌面，麻辣鲜香的街头小吃。",
    search: ["Dan-dan noodles", "Dan dan noodles"],
  },
  {
    name: "小笼包",
    emoji: "🥟",
    desc: "皮薄汤多，一口一个的江南点心。",
    search: ["Soup Dumplings", "Xiaolongbao"],
  },
  {
    name: "臭豆腐",
    emoji: "🧈",
    desc: "外酥内嫩，闻着臭、吃着香的小吃。",
    search: ["Stinky tofu", "Changsha stinky tofu"],
  },
  {
    name: "羊肉串",
    emoji: "🍢",
    desc: "炭火烤制、孜然飘香的国民夜宵。",
    search: ["Spicy lamb skewers", "Lamb skewers China"],
  },
  {
    name: "麻辣烫",
    emoji: "🍲",
    desc: "自选食材、麻辣鲜香的一锅人气小吃。",
    search: ["Malatang china", "Malatang"],
  },
  {
    name: "麻辣香锅",
    emoji: "🍲",
    desc: "荤素一锅、麻辣过瘾的聚会之选。",
    search: ["Malaxiangguo", "Ma La Xiang Guo"],
  },
  {
    name: "宫保鸡丁",
    emoji: "🍗",
    desc: "鸡丁与花生、干辣椒同炒，酸甜微辣的川菜经典。",
    search: ["Kung Pao Chicken", "Kung-pao-shanghai"],
  },
  {
    name: "鱼香肉丝",
    emoji: "🍱",
    desc: "鱼香味型，酸甜辣咸交融的川菜代表。",
    search: ["Fish-flavoured shredded pork", "Yuxiang pork"],
  },
  {
    name: "麻婆豆腐",
    emoji: "🌶️",
    desc: "麻辣鲜香、嫩滑下饭的川菜看家菜。",
    search: ["Mapo tofu", "Billyfoodmabodofu"],
  },
  {
    name: "回锅肉",
    emoji: "🍖",
    desc: "先煮后炒，蒜苗飘香的川菜家常代表。",
    search: ["Twice cooked pork", "Twice-cooked pork"],
  },
  {
    name: "糖醋里脊",
    emoji: "🍖",
    desc: "外酥里嫩，裹满酸甜酱汁的家常名菜。",
    search: ["Sweet and Sour Pork", "Tang cu li ji"],
  },
  {
    name: "夫妻肺片",
    emoji: "🥩",
    desc: "麻辣鲜香的牛肉凉菜，川味经典下酒菜。",
    search: ["Fuqi feipian", "Fuqi Fei Pian"],
  },
  {
    name: "红烧肉",
    emoji: "🥘",
    desc: "浓油赤酱、肥而不腻的江南家常菜。",
    search: ["Red braised pork", "Hong shao pork"],
  },
  {
    name: "东坡肉",
    emoji: "🥘",
    desc: "慢火红烧、酥烂香醇的江南名菜。",
    search: ["Dongpo pork", "Dongpo rou"],
  },
  {
    name: "叫花鸡",
    emoji: "🍗",
    desc: "荷叶包裹、泥烤而成的浓郁香气名菜。",
    search: ["Beggar's chicken", "Beggar chicken"],
  },
  {
    name: "西湖醋鱼",
    emoji: "🐟",
    desc: "酸甜鲜嫩的浙菜名品。",
    search: ["West Lake Fish in Vinegar Gravy", "Xihu cu yu"],
  },
  {
    name: "龙井虾仁",
    emoji: "🍤",
    desc: "茶香虾嫩、清爽雅致的浙菜。",
    search: ["Longjing prawns", "Longjing shrimp"],
  },
  {
    name: "冰糖葫芦",
    emoji: "🍡",
    desc: "糖衣裹山楂，酸甜可口的老北京小吃。",
    search: ["Tanghulu", "Candied hawthorn"],
  },
  {
    name: "双皮奶",
    emoji: "🍮",
    desc: "嫩滑香甜的顺德传统甜品。",
    search: ["Double skin milk dessert", "Double skin milk"],
  },
  {
    name: "豌豆黄",
    emoji: "🍰",
    desc: "豌豆磨泥凝成的细腻清甜，北京宫廷点心。",
    search: ["Wandouhuang", "Wandouhuang Beijing"],
  },
  {
    name: "月饼",
    emoji: "🥮",
    desc: "中秋佳节，馅料丰富的传统点心。",
    search: ["Moon cake", "Mooncake"],
  },
  {
    name: "汤圆",
    emoji: "⚪",
    desc: "软糯香甜，象征团圆的节庆甜品。",
    search: ["Tangyuan dessert", "Glutinous rice balls tangyuan"],
  },
  {
    name: "四川火锅",
    emoji: "🌶️",
    desc: "红汤翻滚、麻辣酣畅的川渝招牌美食。",
    search: ["Sichuan hot pot", "Chengdu hot pot"],
  },
  {
    name: "北京烤鸭",
    emoji: "🦆",
    desc: "皮脆肉嫩，薄饼卷葱丝、蘸甜面酱享用。",
    search: ["Peking duck", "Beijing roast duck"],
  },
  {
    name: "佛跳墙",
    emoji: "🍲",
    desc: "食材丰盛、慢火煨制的闽菜至尊。",
    search: ["Buddha soup", "Buddha jumps over the wall"],
  },
]
