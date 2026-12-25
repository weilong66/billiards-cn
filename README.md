# 台球 —— 免费的在线台球与斯诺克游戏

[![codecov](https://codecov.io/gh/tailuge/billiards/branch/master/graph/badge.svg?token=BH11KRAEL0)](https://codecov.io/gh/tailuge/billiards)
[![CodeFactor](https://www.codefactor.io/repository/github/tailuge/billiards/badge)](https://www.codefactor.io/repository/github/tailuge/billiards)
[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=tailuge_billiards&metric=code_smells)](https://sonarcloud.io/summary/new_code?id=tailuge_billiards)
[![Tests](https://github.com/tailuge/billiards/actions/workflows/main.yml/badge.svg)](https://github.com/tailuge/billiards/actions/workflows/main.yml)
[![Open in Gitpod](https://img.shields.io/badge/Gitpod-Open%20in%20Gitpod-%230092CF.svg)](https://gitpod.io/#https://github.com/tailuge/billiards)
![GitHub](https://img.shields.io/github/license/tailuge/billiards.svg)

[![浏览器中的免费 3D 台球游戏，WebGL 球台从母球后方观察](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/promo.png)](https://billiards.tailuge.workers.dev/?bot=TheFarJaw)

这是一个开源项目，用 TypeScript 把朴素的台球物理引擎搬进浏览器。




## 前言

当前项目 Fork 自 [tailuge/billiards: billiards physics in the browser](https://github.com/tailuge/billiards) ，遵循原项目的**GPL‑3.0**协议。

但是原项目基础上进行了一些个性化修改。

主要修改内容：

- 大部分页面文本机翻为简体中文。

- 多人联机对战使用的服务器改为使用本地轻量级中继服务，不再依赖第三方中继服务。（未进行过压力测试，不建议大流量网站使用）。

- 美食巡游本地化为中华美食。

- 地图巡游增加中国地图。

- README文件翻译为中文。

  

原版英文自述文件：[README_EN.md](README_EN.md)



## 快速开始

### 在线游玩

你不需要安装任何东西，直接在浏览器里打开[在线大厅](https://billiards.tailuge.workers.dev/lobby)即可游玩。

如果你愿意，也可以安装一个轻量的桌面客户端外壳：

- Windows / macOS / Linux：[下载](https://github.com/tailuge/tbilliards/releases/latest)
- Android：直接[下载](https://github.com/tailuge/wbilliards/releases/latest)，或通过 [APKPure](https://apkpure.com/billiards/dev.tailuge.billiards) / [Obtainium](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/tailuge/wbilliards) 获取

### 安装

```bash
# 首次：安装依赖并构建
npm i -g @yarnpkg/cli-dist@4.9.1
yarn install --immutable
yarn build

# 跑一次本地化补丁与翻译
yarn patch:lobby

# 同时启动中继（18765 端口）和静态服务（8080 端口）
yarn serve:multi
```

然后：

- 打开 http://localhost:8080/lobby.html 使用大厅；
- 打开 http://localhost:8080/multi.html 在一个页面上做双人测试；
- 局域网内其他设备用 `http://<你的局域网IP>:8080/lobby.html` 访问即可一起玩。



### 部署

快速部署：将整个文件夹放到需要部署的位置，运行 `yarn serve:multi` 同时启动中继和前端静态服务。

静态部署：运行`yarn build` 和`yarn patch:lobby`后，将 `dist` 目录重命名并放到需要部署的位置，将静态路径设置为该文件夹即可。

生产/长期运行部署（Nginx 托管静态 + pm2 守护中继 + Lucky HTTPS 反向代理，含 NSSM、http-server、任务计划等备选方案）：[DEPLOYMENT.md](DEPLOYMENT.md)



## 在线演示

演示可在所有主流桌面和移动浏览器上运行，使用 WebGL。

- [九球](https://billiards.tailuge.workers.dev/?practice=true) ⬀：开球后与朋友分享回放链接
- [三库开伦](https://billiards.tailuge.workers.dev/?ruletype=threecushion&lod=4) ⬀：对物理和玩家的终极考验（两者都很普通）。可用[新手模式](https://billiards.tailuge.workers.dev/?ruletype=threecushion&practice=true)，或用[练习模式](https://velikodimov.github.io/billiards/dist/index.html?ruletype=threecushion&practice&drill)针对性打磨特定球型
- [Sagu（韩式四球）](https://billiards.tailuge.workers.dev/?ruletype=sagu) ⬀：韩式四球碰球玩法。也可试[5 英尺小桌的 Sagu](https://billiards.tailuge.workers.dev/?ruletype=sagu&tableSize=5)
- [斯诺克](https://billiards.tailuge.workers.dev/?ruletype=snooker&lod=4&tableSize=12) ⬀：等着第一个 147 满分杆上排行榜
- [8 球](https://billiards.tailuge.workers.dev/?ruletype=eightball&lod=4) ⬀：试试高清模式
- [Libre](https://billiards.tailuge.workers.dev/challenge/) ⬀：冲击高分榜
- 与 [Claw](https://billiards.tailuge.workers.dev/?bot=ClawBreak) 和 [TheFarJaw](https://billiards.tailuge.workers.dev/?bot=TheFarJaw) 对战
- [在线多人大厅](https://billiards.tailuge.workers.dev/lobby)：联机台球大厅
- 冲击 hosted on Vercel 的[最高开球分排行榜](https://scoreboard-tailuge.vercel.app/leaderboard)
- 用[图解工具](https://tailuge.github.io/billiards/dist/diagrams/diagrams)检查物理并调整常量
- 摆出花式球并[练习](https://billiards.tailuge.workers.dev/practice)
- 调整三库开伦的[物理参数](https://tailuge.github.io/billiards/dist/diagrams/three)并[优化](https://tailuge.github.io/billiards/dist/fit/viewer)
- 借助 [Web Workers](https://tailuge.github.io/billiards/dist/ww) 并行[调参](https://tailuge.github.io/billiards/dist/fit/common)
- 来自本项目优秀 [fork](https://github.com/velikodimov/billiards) 的三库开伦训练器与[敏感度分析](https://velikodimov.github.io/billiards/dist/index.html?ruletype=threecushion&practice&drill)
- 另一个很棒的 fork：[Italian 5 pin](https://gameland.altervista.org/italian_billiards/lobby.html)
- 为博客文章[导出击球的 SVG 和 PNG 图解](https://billiards.tailuge.workers.dev/diagrams/export?ruletype=threecushion&init=%5B0.12664656341075897%2C-0.566656768321991%2C-0.8321752548217773%2C0.6028573513031006%2C0.2764659821987152%2C0.1675983965396881%5D&initShot=%7B%22cueBallId%22%3A0%2C%22angle%22%3A1.2879289388656616%2C%22power%22%3A2.619999885559082%2C%22offset%22%3A%7B%22x%22%3A-0.28158292174339294%2C%22y%22%3A0.35101431608200073%7D%2C%22elevation%22%3A0%7D)
- 在[极速清台](https://billiards.tailuge.workers.dev/speedrun/)里与时间赛跑清空球台
- 自定义你的[球杆](https://billiards.tailuge.workers.dev/cue)和[墙面装饰](https://billiards.tailuge.workers.dev/wall)，让其他玩家看到
- 参加精心设计的[测验](https://billiards.tailuge.workers.dev/exam/)评估自己的水平
- 追踪 [ELO](https://scoreboard-tailuge.vercel.app/elo)（Glicko2）来衡量对局水平的进步
- 在直球清台中通过进球[揭示球台布面的纹理](https://billiards.tailuge.workers.dev/reveal/)
- 邀请朋友，在[每小时竞技场](https://billiards.tailuge.workers.dev/arena)里（[lichess.org](https://lichess.org/) 风格）在 30 分钟内赢得尽可能多的对局

## 特性

- 对低杆、侧旋和库边反弹进行了良好建模
- 用 WebGL 在手机、Linux、mac 或 Windows 的任意现代浏览器上呈现
- 录制并回放开球
- 基于 nchan nginx 服务器的双人联机模式（本地部署见下文）
- 支持九球、斯诺克、三库和 Sagu 台球规则
- 通过 GitHub Actions 部署到 GitHub Pages、Vercel 和 Render
- 能在性能很弱的机器（如树莓派 4）上运行，也主要在这样的机器上开发

## 本地联机与大厅（本仓库当前状态）

原本的大厅和多人测试依赖第三方中继服务（`billiards-network.onrender.com` 等）。**本仓库已改为完全使用本地中继，不依赖 Docker、`.env` 或任何外部服务**，因此在不连广域网的局域网内，多台设备也能联机游玩。

### 工作方式

- `tools/local-relay.mjs` 是一个单文件 Node 中继，默认监听 `0.0.0.0:18765`：内存维护在线状态、挑战与对局消息；用 `node:sqlite` 把排行榜、战绩、高分、赛区、速通成绩持久化到 `data/relay.sqlite`（已加入 `.gitignore`）。它提供 presence/table/arena 的 WebSocket 订阅与 POST 发布、在线快照、心跳，以及与线上结构一致的大厅数据接口（`/api/summary`、`/api/match-results`、`/api/rank`、`/api/match-replay`、`/api/arena`、`/api/stats` 等）。地图页的球厅积分也由它提供：`GET /api/clubs/points` 按 `matches.club`（来自对局链接的 `?club=`）汇总胜者得分 `points` 与对局数 `visits`，可用 `yarn test:clubs` 独立验证。
- 页面与源码中所有指向第三方中继的地址都已移除，URL 一律由当前访问的主机名派生（`window.location.hostname`），所以 localhost、LAN IP、生产部署都只会连接随站点一起部署的中继。
- `tools/patch-lobby-local.mjs` 把 `@tailuge/messaging` crossdeploy 生成的 `lobby` / `arena` / `challenge` / `map` / `reveal` / `speedrun` bundle，以及 dist 下 HTML 里的内联请求与资源链接，全部改为本地地址。
- `tools/translate-lobby-zh.mjs` 把大厅 bundle 里的繁体语言包、每日提示和硬编码英文 UI 文本统一改为简体中文。
- `tools/translate-bundles-zh.mjs` 还会把 `challenge` / `map` / `reveal` 共用顶栏里的在线人数、奇数人数时的“别独吃，一起吃吧！”提示和大厅链接统一改为简体中文。
- `/reveal`（打台球翻牌收集页）的标题、SEO 信息、卡片/牌组按钮、重置确认、牌组名称和页脚已译为中文，并默认选中中文说明页签；页内的六种语言说明面板是多语言展示，按语言标签保留原文。
- `/`（三库开伦分析游戏首页，`dist/index.html`）的“用你的语言玩台球”列表也已译为中文：韩文、日文、繁体中文及土耳其语/德语/西班牙语/荷兰语/越南语/法语条目统一改为简体中文，链接仍指向各自语言页面；页尾关键词列表保留多语言检索词。脚本为 `tools/translate-index-zh.mjs`，幂等可重复执行。
- `/challenge`（四球刷高分解锁美食的闯关页）已**完整中国化**：`tools/sinicize-challenge.mjs` 把全页韩文文案、JSON-LD/SEO 元信息和运行时提示改为简体中文，并把原本 32 道韩国料理替换为 32 道中国菜（八大菜系 + 小吃甜点，按解锁顺序从葱油饼、小笼包一路升级到北京烤鸭、佛跳墙）。配图为 Wikimedia Commons 的真实中餐实拍图，已下载到 `dist/challenge/images/` 本地目录，离线/局域网也能显示；每张图的来源与授权信息随菜谱数据保留。菜谱定义在 `tools/challenge-cn-dishes.mjs`，图片清单在 `tools/challenge-cn-images.json`。该脚本已接入 `yarn patch:lobby`，幂等可重复执行。

### 快速开始

```bash
# 首次：安装依赖并构建
npm i -g @yarnpkg/cli-dist@4.9.1
yarn install --immutable
yarn build

# 跑一次本地化补丁与翻译
yarn patch:lobby

# 同时启动中继（18765 端口）和静态服务（8080 端口）
yarn serve:multi
```

然后：

- 打开 `http://localhost:8080/lobby.html` 使用大厅；
- 打开 `http://localhost:8080/multi.html` 做双人测试；
- 局域网内其他设备用 `http://<你的局域网IP>:8080/lobby.html` 访问即可一起玩。

### 本地化相关命令

| 命令 | 作用 |
| :--- | :--- |
| `yarn relay` | 仅启动本地中继（18765 端口） |
| `yarn serve` | 仅启动静态服务（webpack watch + http-server，8080 端口） |
| `yarn serve:multi` | 同时启动中继与静态服务 |
| `yarn patch:lobby` | 对 crossdeploy 产物执行本地化补丁 + 简体中文翻译 + 首页/挑战页/翻牌页中文化（幂等） |
| `yarn sinicize:challenge` | 单独重跑 `/challenge` 页中国化（需先有本地图片） |
| `yarn fetch:challenge-images` | 重新从 Wikimedia 搜索并下载 32 张中餐图到本地（需联网） |
| `yarn test:relay` | 双客户端冒烟测试：presence、握手、消息收发 |
| `yarn test:lobby` | 大厅接口冒烟测试（自启独立中继与临时库，结束自动清理） |
| `yarn relay:reset` | 清空本地 SQLite 数据（需先停止中继） |

说明：本地中继只覆盖本地联调所需的传输与数据能力，数据全部存在本机 SQLite 中，重启服务不会丢失；清空用 `yarn relay:reset`。中继默认使用不常用端口 `18765`，避免与占用 80 端口的 nginx/Apache 冲突；前端（`src/network/client/constants.ts`、`tools/patch-lobby-local.mjs` 生成的各个大厅/竞技场 bundle、`dist/multi.html` 等）已统一指向该端口。回放跳转默认指向 `http://localhost:8080/`，可用环境变量 `GAME_BASE_URL` 覆盖；中继数据库路径可用 `RELAY_DB_PATH` 覆盖，端口可用 `--port` 或 `PORT` 覆盖（若改端口，需同步修改前端常量与 `tools/patch-lobby-local.mjs` 中的 `relayPort` 后重新 `yarn build` 和 `yarn patch:lobby`）。

## 参考资料

- 球体力学论文：[Han 2005](https://billiards.colostate.edu/physics_articles/Han_paper.pdf)，以及 [Kiefl](https://ekiefl.github.io/2020/04/24/pooltool-theory/#3-han-2005) 的重要修正
- [库边](https://billiards.colostate.edu/physics_articles/Mathavan_IMechE_2010.pdf)、[最大旋转](https://billiards.colostate.edu/technical_proofs/new/TP_B-17.pdf)、仿真与常量 [1](https://savoirs.usherbrooke.ca/bitstream/handle/11143/6598/MR91690.pdf?sequence=1) [2](http://citeseerx.ist.psu.edu/viewdoc/download?doi=10.1.1.89.4627&rep=rep1&type=pdf) [3](https://www.researchgate.net/publication/228634093_Bounce_of_a_spinning_ball_near_normal_incidence) [4](https://billiards.colostate.edu/technical_proofs/new/TP_B-6.pdf) [5](https://billiards.colostate.edu/faq/physics/physical-properties/)
- 3D 图形使用 [three.js](https://threejs.org/docs/index.html#api/math/Vector3)
- README 中的方程用内联 [LaTeX](https://www.codecogs.com/eqnedit.php?latex=\dot{a}) 编辑

### 关键方程

基于 [Han 2005](https://billiards.colostate.edu/physics_articles/Han_paper.pdf) 论文。

#### 表面速度

$$\vec{v}_a = \vec{v} + (\vec{up} \times R\vec{\omega})$$

#### 滑动

$$\dot{v} = -\mu g \frac{\vec{v}_a}{|\vec{v}_a|}$$

$$\dot{\omega} = -\frac{5}{2}\frac{\mu g}{R} \frac{\vec{v}_a}{|\vec{v}_a|}$$

$$\dot{\omega}_z = -\frac{5}{2}\frac{M_z}{mR^2} \text{sgn}(\omega_z)$$

#### 滚动

$$\dot{v} = -\frac{5}{7}\frac{M_{xy}}{mR} \frac{\vec{up} \times \vec{\omega}}{|\vec{\omega}|}$$

$$\dot{\omega} = -\frac{5}{7}\frac{M_{xy}}{mR^2} \frac{\vec{\omega}}{|\vec{\omega}|}$$

其中

$M_{xy} = \frac{7}{5\sqrt{2}} R \mu m g$ ， $M_z = \frac{2}{3} \mu m g \rho$

#### 碰撞

基于 [Alciatore](https://billiards.colostate.edu/technical_proofs/new/TP_A-14.pdf) 的论文，纳入球间少量摩擦造成的 throw 效应。证明[代码](./src/model/physics/collisionthrow.ts)与论文一致性的图见 [Mathavan 模型验证图解](https://tailuge.github.io/billiards/dist/diagrams/mathavan)。

对球 $a$：

$$\vec{v}_a \leftarrow \vec{v}_a + \frac{J_{\text{normal}}}{m}\hat{n} + \frac{J_{\text{tangential}}}{m}\hat{t}$$

$$\vec{\omega}_a \leftarrow \vec{\omega}_a + \frac{1}{I} (\vec{r}_a \times \vec{J}_{\text{tangential}})$$

对球 $b$：

$$\vec{v}_b \leftarrow \vec{v}_b - \frac{J_{\text{normal}}}{m}\hat{n} - \frac{J_{\text{tangential}}}{m}\hat{t}$$

$$\vec{\omega}_b \leftarrow \vec{\omega}_b + \frac{1}{I} (\vec{r}_b \times \vec{J}_{\text{tangential}})$$

其中：

接触点的相对速度为：

$$\vec{v}_{\text{rel}} = (\vec{v}_a - \vec{v}_b) + \vec{r}_a \times \vec{\omega}_a - \vec{r}_b \times \vec{\omega}_b$$

$$\vec{v}_{\text{slip}} = \vec{v}_{\text{rel}} - (\vec{v}_{\text{rel}} \cdot \hat{n}) \hat{n}$$

$\vec{r}_a = -R \cdot \hat{n}$ ， $\vec{r}_b = R \cdot \hat{n}$

$J_{\text{normal}} = \frac{-(1 + e)v_{\text{rel,normal}}}{(2/m)}$

$J_{\text{tangential}} = \min\left( \frac{\mu J_{\text{normal}}}{v_{\text{rel}}}, \frac{1}{7} \right)(-v_{\text{rel,tangential}})$

$\hat{n}$：沿两球心连线的法向单位向量。

$\hat{t}$：垂直于 $\hat{n}$ 的切向单位向量。

#### 库边反弹

基于 [Mathavan](https://billiards.colostate.edu/physics_articles/Mathavan_IMechE_2010.pdf) 的论文。论文中的许多[图](https://tailuge.github.io/billiards/dist/diagrams/mathavan)都被复现以验证正确性。

库边接触点 I 处的滑动速度

$$
ẋ_I = \dot{v_x} + \dot{\omega_y} R \sin \theta - \dot{\omega_z} R \cos \theta \qquad
ẏ'_I = -\dot{v_y} \sin \theta + \dot{\omega_x} R
$$

$$
\phi = \arctan\left(\frac{ẏ'_I}{ẋ_I}\right) \qquad
s = \sqrt{(ẋ_I)^2 + (ẏ'_I)^2}
$$

桌面接触点 C 处的滑动速度

$$
ẋ_C = \dot{v_x} - \dot{\omega_y} R \qquad
ẏ_C = \dot{v_y} + \dot{\omega_x} R
$$

$$
\phi' = \arctan\left(\frac{ẏ_C}{ẋ_C}\right) \qquad
s' = \sqrt{(ẋ_C)^2 + (ẏ'_C)^2}
$$

压缩与恢复阶段球心速度的数值解。

$$
(\dot{v_x})_{n+1} - (\dot{v_x})_n = - \frac{1}{M} \left[\mu_w \cos(\phi) + \mu_s \cos(\phi') \cdot (\sin \theta + \mu_w \sin(\phi) \cos \theta)\right] \Delta P_I
$$

$$
(\dot{v_y})_{n+1} - (\dot{v_y})_n  = - \frac{1}{M} \left[ \cos \theta - \mu_w \sin \theta \sin \phi + \mu_s \sin \phi' \cdot \left( \sin \theta + \mu_w \sin \phi \cos \theta \right) \right] \Delta P_I
$$

球角速度的数值解

$$
(\dot{\omega_x})_{n+1}−(\dot{\omega_x})_n = -\frac{5}{2MR}[\mu_w \sin(\phi) + \mu_s \sin(\phi') \times (\sin(\theta) + \mu_w \sin(\phi)\cos(\theta))]\Delta P_I
$$

$$
(\dot{\omega_y})_{n+1}−(\dot{\omega_y})_n = -\frac{5}{2MR}[\mu_w \cos(\phi)\sin(\theta) - \mu_s \cos(\phi') \times (\sin(\theta) + \mu_w \sin(\phi)\cos(\theta))]\Delta P_I
$$

$$
(\dot{\omega_z})_{n+1}−(\dot{\omega_z})_n = \frac{5}{2MR}(\mu_w \cos(\phi)\cos(\theta))\Delta P_I
$$

$\theta$ 是接触点高于球心的角度常量，$\sin(\theta) = 2/5$。$\mu_s$ 是球与台面间的滑动摩擦系数，$\mu_w$ 是球与库边间的滑动摩擦系数。

沿 $Z'$ 轴（从球心指向 I）在接触点 $I$ 处法向力所做的功

$$
W_{Z'}^I(P_I^{(n+1)}) = W_{Z'}^I(P_I^{(n)}) + \frac{\Delta P_I}{2} \left( z'_I(P_I^{(n+1)}) + z'_I(P_I^{(n)}) \right)
$$

假设球在 +y 库边反弹。压缩阶段迭代直到

$$\dot{v}_y \le 0$$

恢复阶段继续迭代，直到做功满足

$$W_{Z'}^I \ge e_e^2 W_{\text{compression}}$$

论文未给出的部分 Mathavan 方程经过推断，以补全数值解。

#### Stronge 柔性库边模型

基于 [Stronge](https://doi.org/10.1017/9781139050227) 的著作《Impact Mechanics》。该解析模型考虑库边变形的柔性，并把碰撞分为三种滑动状态求解。

库边接触点处的接触速度：

$$\vec{V}_c = \vec{v} - (\vec{\omega} \times R \hat{n})$$

状态分类由比值 $v_{\text{ratio}} = v_{t0} / v_{n0}$ 以及涉及摩擦系数 $\mu$、恢复系数 $e_n$ 和质量矩阵系数 $\beta$ 的阈值决定：

| 状态 | 条件 |
| :--- | :--- |
| 全程滑动 | $v_{\text{ratio}} > \mu \left( (1 + e_n) \beta_{\text{ratio}} - \frac{\eta^2}{e_n} \right)$ |
| 初始黏着 | $v_{\text{ratio}} < \mu \eta^2$ |
| 滑动-黏着-滑动 | 以上皆非 |

其中 $\eta^2$ 由频率比 $\omega_t/\omega_n$ 推导。

由标量求解结果 $v_{nf}$ 和 $v_{tf}$ 重建速度：

$$\Delta v_n = \frac{v_{nf} - v_{n0}}{\beta_n} , \quad \Delta v_t = \frac{v_{tf} - v_{t0}}{\beta_t}$$

最终更新：

$$\vec{v} \leftarrow \vec{v} + \Delta v_n \hat{n} + \Delta v_t \hat{t}$$
$$\vec{\omega} \leftarrow \vec{\omega} + \frac{mR}{I} (-\hat{n} \times \Delta v_t \hat{t})$$

## 常用命令

### 本地搭建与构建

```shell
npm i -g @yarnpkg/cli-dist@4.9.1
yarn --version
yarn install --immutable
yarn build
yarn gltfpack
```

这会在 `/dist` 生成用于生产部署的产物（例如部署到 GitHub 静态页面）。

> 注：Node 26 不再自带 Corepack，因此需直接安装 CLI。新检出仓库后要先跑 `yarn build` 生成 `src/utils/version.ts`，单纯 `yarn dev` 无法解析该导入。

### 运行

```shell
yarn serve
```

然后在浏览器打开 <http://localhost:8080/> 游玩。若需要联机大厅与多人测试，改用 `yarn serve:multi`（同时启动本地中继）。

### 测试

```shell
yarn test
yarn coverage
```

### 维护

```shell
yarn deps
yarn upgrade -L
yarn prettify
```

### 双人联机

```shell
yarn serve:multi
```

然后打开 <http://localhost:8080/multi.html> 查看选项。消息服务器使用随仓库一起部署的本地中继（见上文的「本地联机与大厅」），不再是公共 nchan。

## 操作

可使用鼠标、触控板、触摸屏或键盘：

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇦</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇨</kbd> 瞄准

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">Control</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇦</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇨</kbd> 精细瞄准

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇧</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇩</kbd> 高杆与低杆

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">Shift</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇦</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">⇨</kbd> 侧旋

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">Space</kbd> 击球 —— 长按加大力度

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">A</kbd> 切换瞄准辅助线

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">M</kbd> 马瑟角度

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">O</kbd> 切换视角

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">F</kbd> 全屏

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">C</kbd> 聊天

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">H</kbd> 帮助

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">+</kbd>
<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">-</kbd> 镜头高度

### 鼠标

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">滚轮</kbd> 击球力度

<kbd style="border: 1px solid #aaa; border-radius: 0.2em; padding: 0.1em 0.3em; font-size: 0.85em;">双击</kbd> 击球

## 轨迹拟合、机器学习与仿真

物理引擎是确定性的，而且足够小，可以批量运行：在纯 TypeScript 下，4 核 CPU 上每秒约 500 次推演，可跨 worker 线程、在浏览器中通过 Web Workers 运行，或在 Node 下无头运行。

因此它可用于把模型拟合到真实球台录制的击球数据，估算滚动与滑动摩擦、旋转衰减、恢复系数和库边偏转。[多球物理优化器](https://tailuge.github.io/billiards/dist/fit/common)是上手的起点。它也是强化学习、连续控制、蒙特卡洛树搜索和合成数据生成的快速测试环境。

[Web Worker 页面](https://tailuge.github.io/billiards/dist/ww)记录了 worker 协议、并行推演、无头 Node 脚本、批处理和运行时参数覆盖。

欢迎贡献与实验。

## 历史快照

2018 年 7 月

![浏览器中渲染的 WebGL 球台，2018 年 7 月](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/t1.png)

2021 年 3 月

![斯诺克风格球台与改进的球杆渲染，2021 年 3 月](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/t3.png)

2023 年 8 月（移动端）

| 俯视 | 瞄准 |
| :--: | :--: |
| <kbd>![移动端屏幕上用于规划击球的俯视镜头](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/mobile1.jpg)</kbd> | <kbd>![移动触摸屏上沿球杆方向的瞄准视角](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/mobile2.jpg)</kbd> |

[![2026 年台球游戏视频](https://img.youtube.com/vi/jGNB_XLTjnU/0.jpg)](https://www.youtube.com/watch?v=jGNB_XLTjnU)

![小桌上的三库开伦](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/minithree.png)

![Sagu 挑战](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/sagucard.jpg)

![三库开伦](https://raw.githubusercontent.com/tailuge/billiards/master/dist/images/three630x500.png)

## Star 历史

[![RepoStars](https://www.repostars.dev/api/og?repos=tailuge/billiards&theme=light)](https://www.repostars.dev/api/og?repos=tailuge/billiards&theme=light)

## 许可

本项目为开源项目，采用 GNU 通用公共许可证 —— 详见 [LICENSE](LICENSE) 文件。

## 关键词

台球、台球模拟器、在线台球、免费台球游戏、台球游戏、斯诺克游戏、8 球、9 球、三库开伦台球、三库碰球、开伦台球、四球台球、开源台球、ビリヤード、ビリヤードゲーム、無料ビリヤード、3クッション、スリークッション、9ボール、당구、무료 당구、온라인 당구、당구 게임、3쿠션、사구、스누커、Bida 3 băng、bi-a 3 băng、Biliar 3 bandas、billar a tres bandas、billar de carambolas、jugar billar carambolas、billar online gratis、Üç bant bilardo、üç bant、driebanden、biljart、gratis biljart、biljart spel、Carom3D、ShootersPool

## 相关提及

[Molbergen](https://pbc-molbergen.de/Simulator.html)、[Bored](https://www.bored.com/link/tailuge-github-io-billiards/)、[AZBilliards](https://forums.azbilliards.com/threads/open-source-three-cushion-simulator.587516/)、[itch.io](https://tailuge.itch.io/)、[SnookerForum](https://www.thesnookerforum.co.uk/board/forum/other-cuesports/billiards/1045334-3-cushion-billiards)、[GameJolt](https://gamejolt.com/games/billiards/1083832)、[Billard-aktuell](https://billard-aktuell.de/forum/viewtopic.php?t=59609)、[Naver](https://blog.naver.com/jasuil/224416229214)、[Tistory](https://news11213.tistory.com/1)、[Ameblo](https://ameblo.jp/tailuge/entry-12981511558.html)、[r/billiards](https://www.reddit.com/r/billiards/comments/1upm8vu/speedrun/)、[FMHY](https://github.com/fmhy/FMHY/wiki/Gaming)、[AppImageHub](https://www.appimagehub.com/p/2365428/)、[WebGames](https://webgames.me/play/billards-by-tailuge)、[IOGame](https://iogame.io/games/billiards-by-tailuge)、[RepoRank](https://reporank.net/en/repo/tailuge-billiards.html#repo-feedback)、[IndexPage](https://indexpage.org/search?q=billiards)、[Slowden](https://slowden.com/games/tailuge-billiards/)、[Foundplay](https://foundplay.io/games/billiards)、[Damoang](https://damoang.net/lecture/11746)
