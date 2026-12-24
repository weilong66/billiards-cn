# 台球游戏 Windows 部署手册（Nginx 静态 + pm2 中继 + HTTPS 反向代理）

以 **Nginx 托管静态 + pm2 守护中继** 为主流程；此外提供全量 NSSM 服务化、http-server 当静态服务、纯任务计划程序拉起等作为**备选方案**（见文末）。

流程：`yarn build` + `yarn patch:lobby` 出生产产物 → 中继用 `node tools/local-relay.mjs` 单独跑、静态用 Nginx 托管 `dist/` → 中继用 pm2 守护并开机自启 → 需要外网 HTTPS 时用其它方式反向代理实现。

最终即使关掉窗口、进程崩溃、机器重启都能稳定长期运行。

## 端口与进程分工

| 进程             | 端口                    | 启动方式           | 说明                                                         |
| :--------------- | :---------------------- | :----------------- | :----------------------------------------------------------- |
| 中继 relay       | **18765**               | pm2 守护           | 纯 Node，无 Docker/`.env`；战绩写入项目根目录 `data/relay.sqlite`（重启不丢） |
| 静态 web         | **8080**                | Nginx 托管 `dist/` | 大厅/游戏页与 WebGL 资源                                     |
| TLS 入口（可选） | **443**                | 反向代理           | 反向代理到 8080，并把中继路径转给 18765                      |

***

## 第 0 步：先构建一次生产产物（只做一次）

在项目根目录执行：

```powershell
npm i -g @yarnpkg/cli-dist@4.9.1   # Node 26 不带 Corepack，需先装 yarn CLI
yarn install --immutable
yarn build
yarn patch:lobby
```

完成后会得到 `dist/` 目录（打好本地化/中文化补丁，前端已指向 18765 中继），它就是接下来 Nginx 要托管的根目录。

***

## 第 1 步：Nginx for Windows 托管静态

### 1.1 安装

从 nginx.org 下载 Windows 稳定版 zip，解压到一个无中文、无空格的路径，例如 `D:\nginx`（解压后里面有 `nginx.exe`、`conf\nginx.conf`）。

### 1.2 配置

配置 `nginx\conf\nginx.conf`文件，把 `http { ... }` 里的 `server` 块替换/新增为下面内容（路径用正斜杠，Windows 下 Nginx 也认）：

  - 注意：`root` 路径要指向你自己的目录。

```nginx
server {
    listen       8080;
    server_name  _;

    # 指向第 0 步产出的 dist 目录（绝对路径，正斜杠）
    root   "D:/billiards/dist";

    # 首页按顺序优先 index.html；不要写成 lobby.html 否则会导致点任何模式都回到大厅。
    index  index.html lobby.html;

    # 之类的跳转默认会拼出 `http://域名:8080/xxx/`，把 https 打回明文；
    # 关掉绝对跳转后输出相对 Location，浏览器会留在当前协议/端口上。
    absolute_redirect off;

    # 局域网联机对延迟敏感，开启 gzip 减小 WebGL 资源体积
    gzip            on;
    gzip_min_length 1024;
    gzip_types      text/plain text/css application/javascript application/json image/svg+xml;

    location / {
        try_files $uri $uri.html $uri/ =404;
    }

    # WebGL/JS 资源可长缓存；lobby 等入口页不缓存，避免更新后加载旧版
    location ~* \.(js|css|png|jpg|jpeg|webp|svg|wasm|glb|gltf)$ {
        expires 7d;
        add_header Cache-Control "public";
    }
    location ~* \.(html|json)$ {
        add_header Cache-Control "no-cache";
    }
}
```

> 纯 HTTP 局域网玩法下，中继的 18765 由浏览器直连，Nginx **不要**为它写 `proxy_pass`。只有前面套了 HTTPS（第 6 步）才需要加中继转发。

### 1.3 启动与测试

```powershell
cd /d D:\nginx
start nginx
```

浏览器打开 `http://localhost:8080/lobby.html`，能进大厅即静态 OK。
改配置后重载：`nginx -s reload`；停止：`nginx -s quit`。

### 1.4 Nginx 开机自启

最省心是用 NSSM 把 nginx 注册成系统服务（无窗口、开机自启、崩溃拉起）：

```powershell
# 下载 nssm 后，把 nssm.exe 放 PATH 或写全路径
nssm install NginxWeb "D:\nginx\nginx.exe"
nssm set NginxWeb AppDirectory "D:\nginx"
nssm set NginxWeb AppStdout "D:\nginx\logs\nssm-out.log"
nssm set NginxWeb AppStderr "D:\nginx\logs\nssm-err.log"
nssm start NginxWeb
```

> `AppDirectory` 必须是 `D:\nginx`（Nginx 用相对路径找 conf/logs）。
> 不想装 NSSM，也可用「任务计划程序」建一个「计算机启动时」运行 `D:\nginx\nginx.exe`（起始于 `D:\nginx`）的任务，效果类似但守护能力弱一些。

***

## 第 2 步：pm2 守护中继（用随本手册交付的 ecosystem.config.json）

### 2.1 安装 pm2

```powershell
npm i -g pm2
```

### 2.2 放置并修改配置文件

创建 `ecosystem.config.json` 将以下内容复制进去：

```json
{
  "apps": [
    {
      "name": "billiards-relay",
      "script": "tools/local-relay.mjs",
      "cwd": "D:\\billiards",
      "interpreter": "C:\\Program Files\\nodejs\\node.exe",
      "args": "--port 18765",
      "exec_mode": "fork",
      "instances": 1,
      "autorestart": true,
      "restart_delay": 3000,
      "min_uptime": "10s",
      "max_restarts": 10,
      "exp_backoff_restart_delay": 200,
      "watch": false,
      "env": {
        "NODE_ENV": "production",
        "PORT": 18765,
        "RELAY_DB_PATH": "data/relay.sqlite",
        "GAME_BASE_URL": "http://192.168.1.100:8080/"
      },
      "out_file": "logs/relay-out.log",
      "error_file": "logs/relay-error.log",
      "merge_logs": true,
      "time": true
    }
  ]
}
```

---

需要修改的字段：

| 字段                | 当前占位                           | 改成什么                                                     |
| ------------------- | ---------------------------------- | ------------------------------------------------------------ |
| `cwd`               | `D:\billiards`                  | 你的项目根目录绝对路径（**最关键**，决定 `data/relay.sqlite` 落在哪，错了会新建空库） |
| `interpreter`       | `C:\Program Files\nodejs\node.exe` | 你的 node.exe 绝对路径（`where node` 查看）                  |
| `env.GAME_BASE_URL` | `http://192.168.1.100:8080/`       | 局域网访问地址（内网 IP + 静态端口）；走 HTTPS 时改成 `https://域名/`（见第 6 步） |
| `env.PORT` / `args` | `18765`                            | 一般不要改，如果被占用需要修改，需同步前端常量与 `tools/patch-lobby-local.mjs` 后重新 build。 |

### 2.3 启动 + 保存进程快照

```powershell
cd /d D:\billiards
pm2 start ecosystem.config.json
pm2 list
pm2 logs billiards-relay --lines 30     # 确认监听 18765、SQLite 正常
pm2 save                                # 保存进程列表，供开机 resurrect
```

### 2.4 常用运维命令

```powershell
pm2 restart billiards-relay     # 重启
pm2 reload  billiards-relay     # 平滑重载
pm2 stop    billiards-relay     # 停止
pm2 delete  billiards-relay     # 移除守护
pm2 monit                       # 实时看日志与 CPU/内存
```

***

## 第 3 步：pm2 开机自启（Windows 关键差异）

`pm2 startup` 在 Windows 上**不可用**（它只生成 systemd/upstart 脚本）。Windows 可以用「任务计划 + pm2 resurrect」实现开机自启。

### 方案 A：任务计划程序（推荐，无需第三方）

以**管理员 PowerShell** 创建开机任务（开机时以当前用户身份 resurrect，保留 pm2 的进程快照）：

```powershell
schtasks /Create /TN "pm2_billiards" /SC ONSTART ^
  /RU "你的Windows用户名" /RP "你的密码" ^
  /TR "cmd /c cd /d D:\billiards && pm2 resurrect"
```

> - `ONSTART` 是开机触发，比 `ONLOGON`（需登录）更适合无人值守的常驻机/NAS。
> - `resurrect` 会按 `pm2 save` 保存的快照把所有 app 拉起来。**改过 ecosystem 或增删 app 后记得重新 `pm2 save`**。
> - 若嫌密码明文麻烦，可在「任务计划程序」图形界面里建同名任务：触发选「计算机启动时」，操作填 `cmd /c cd /d D:\billiards && pm2 resurrect`，安全选项勾「不管用户是否登录都要运行」，由界面代管凭据。

### 方案 B：把 pm2 本身注册成 NSSM 服务

```powershell
nssm install PM2 "C:\Program Files\nodejs\node.exe" "C:\Users\你的用户\AppData\Roaming\npm\node_modules\pm2\bin\pm2 resurrect"
nssm set PM2 AppDirectory "D:\billiards"
nssm start PM2
```

> pm2 的全局安装路径用 `npm root -g` 确认。两个方案二选一即可，不要同时配，避免重复拉起。

***

## 第 4 步：防火墙放行（否则别人连不上）

局域网 HTTP 直连时，中继 18765 是浏览器**直连**的，必须单独放行，不能只开静态端口（本机静态是 8080）。管理员 PowerShell：

```powershell
netsh advfirewall firewall add rule name="Billiards Web 8080" dir=in action=allow protocol=TCP localport=8080
netsh advfirewall firewall add rule name="Billiards Relay 18765" dir=in action=allow protocol=TCP localport=18765
```

若设置了反向代理，则只需放行反向代理使用的端口 443，18765/8080 留本机即可（见第 6 步）

***

## 第 5 步：验证

1. 本机：浏览器 `http://localhost:8080/lobby.html`，进大厅、开一局。
2. 局域网：另一台设备用 `http://<你的内网IP>:8080/lobby.html` 进大厅，能看到在线玩家、能匹配 = 中继 18765 通畅。
3. 长跑测试：`pm2 restart billiards-relay` 后战绩仍在（说明读的是同一个 `data/relay.sqlite`）。
4. 重启测试：重启机器后 `pm2 list` 能看到 billiards-relay 自动恢复、`netstat -ano | findstr 8080` 能看到 Nginx 在监听。

***

## 第 6 步：HTTPS 部署（TLS 入口 443 → nginx 8080）

前面 1～5 步是「HTTP + 中继直连 18765」。一旦页面走 HTTPS（例如 `https://billiards.example.com/`），浏览器会以**混合内容**为由拦掉 `http://主机:18765` 的请求和 `ws://主机:18765` 的 WebSocket，控制台就是 `Mixed Content` / `Failed to construct 'WebSocket'` 那一串报错。

原因不在 Nginx 配错，而是前端把中继地址写死成了 `http://` 和 `ws://`。修复分两半：**前端按协议自适应 + 在同一 TLS 入口代理中继路径**。



### 6.1 nginx（监听 8080）加中继转发

在原有 8080 的 `server { }` 里追加（其它配置不动）：

```nginx
    # ---- 中继（pm2 守护的 tools/local-relay.mjs，监听 127.0.0.1:18765）----
    # 普通 JSON 接口：/api/arena、/api/summary、/api/usage/...、/api/stats 等
    location /api/ {
        proxy_pass         http://127.0.0.1:18765;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $http_x_forwarded_proto;
    }

    # 大厅/球桌/竞技场的发布接口
    location /publish/ {
        proxy_pass         http://127.0.0.1:18765;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Forwarded-Proto $http_x_forwarded_proto;
    }

    # 在线列表与对局推送的 WebSocket：放行 Upgrade，并关掉读超时
    location /subscribe/ {
        proxy_pass         http://127.0.0.1:18765;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade           $http_upgrade;
        proxy_set_header   Connection        "upgrade";
        proxy_set_header   Host              $host;
        proxy_set_header   X-Forwarded-Proto $http_x_forwarded_proto;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # 中继提供的 /player/<名字> 跳转（跳到 /elo 排行榜）
    location ^~ /player/    { proxy_pass http://127.0.0.1:18765; }
    location = /leaderboard { proxy_pass http://127.0.0.1:18765; }

    # 大厅的健康检查：前端拿 WebSocket 基址换成 http(s) 再拼 /health，
    # 中继自己就有这个接口，别让它落到静态目录上变成 404
    location = /health { proxy_pass http://127.0.0.1:18765; }
```

> 用 `127.0.0.1` 而不是 `localhost`，避免 Windows 上解析到 `::1` 时连不上。改完 `nginx -s reload`。



### 6.2 中继自身的回调地址

`ecosystem.config.json` 的 `env.GAME_BASE_URL` 是「回放/排名跳转到对局页」用的，要改成 HTTPS 访问地址，否则点回放会跳到打不开的 `http://内网IP:端口`：

```json
"GAME_BASE_URL": "https://billiards.example.com/"
```

改完 `pm2 restart billiards-relay && pm2 save`。

### 6.3 验证

1. `https://billiards.example.com/api/summary` 能返回 JSON（`/api/` 穿透反向代理 + nginx 到底了）。
2. `https://…/lobby.html` 控制台无 `Mixed Content`；Network 里 WebSocket 是 `wss://…/subscribe/presence/lobby?...` 且状态 101（101 是反向代理与 nginx 两跳都放行 Upgrade 的证据）。
3. 大厅能看到在线玩家、能匹配、能开一局 = 整链路 OK。
4. 局域网照旧：`http://192.168.1.100:8080/lobby.html` 仍然能进、能玩（HTTP 模式不走反向代理，前端还是直连 18765）。

***

## 常见问题

- **如何备份**：只需备份项目根目录的 `data/relay.sqlite`（全部战绩/排行榜）。清空用 `yarn relay:reset`（须先 `pm2 stop billiards-relay`，占用会失败）。
- **中继起不来**：`pm2 logs billiards-relay` 看报错；多半是 `cwd` 或 `interpreter` 路径不对，或 Node 版本过旧（`node:sqlite` 需要较新的 Node，建议 Node 22+）。
- **端口占用**：`netstat -ano | findstr 18765` / `findstr 8080` / `findstr 443`，确认没被其它程序占。
- **Nginx 改完不生效**：检查 `root` 是否真指向 `dist`、路径用正斜杠、是否 `nginx -s reload` 成功。
- **点任意模式按钮都「回到大厅」，地址栏变成 `/?ruletype=…`**：大厅的模式按钮跳的是根路径，而 nginx 的 `index` 把 `lobby.html` 排在 `index.html` 前面，根路径就返回了大厅页。改成 `index index.html lobby.html;` 再 `nginx -s reload` 即可（`http-server` 默认 index 是 `index.html`，所以本地开发不会出现）。
- **`/health` 404**：HTTPS 同源模式下，前端把 WebSocket 基址的 `ws(s)` 换成 `http(s)` 再拼 `/health`，这个接口在中继上；nginx 没代理就会落到静态目录。加 `location = /health { proxy_pass http://127.0.0.1:18765; }`。
- **`/room`、`/wall?userName=`、`/cue`、`/practice` 这类 404**：它们对应 dist 下的同名 `.html`（上游由 CDN 做无扩展名重写）。把 `location /` 改成 `try_files $uri $uri.html $uri/ =404;` 即可，一条规则覆盖全部无扩展名页面。
- **点「排行榜/ELO」先跳到 `http://域名:8080/elo/`（被降级成明文）**：目录链接 `/elo` 会由 nginx 补斜杠并生成绝对跳转，而 nginx 只监听明文 8080，于是 Location 变成 http + 8080。在 8080 的 server 块里加 `absolute_redirect off;`（输出相对跳转），浏览器就会留在 `https://…/elo/`。`/speedrun`、`/challenge`、`/reveal`、`/exam` 同理，一条配置全解决。
- **`/elo/` 页面报 Mixed Content 请求 `http://域名/api/summary`**：`dist/elo/index.html` 里原来先试绝对地址再退回相对地址，HTTPS 下绝对地址必然被拦。已改为「先 `/api/summary`（同源），失败再退回带协议的绝对地址」，该页面是静态文件，随 `dist/` 一起同步即可。
- **能进大厅但匹配不上/连不上中继**：几乎都是 18765 防火墙没放行，或 `GAME_BASE_URL`/访问主机名不对导致前端拼出的中继地址不可达。
- **HTTPS 下报 `Mixed Content` / `insecure WebSocket`**：说明前端还在用旧的 `http://主机:18765`，按第 6 步重跑 `yarn build` + `node tools/patch-lobby-local.mjs`，并确认 nginx 的 8080 块里已代理 `/api/`、`/publish/`、`/subscribe/`。
- **443 能开页面但 WebSocket 连不上（101 之后立刻断 / 一直 pending）**：反向代理那条规则超时太短，或没透传 `Upgrade`；把空闲超时调到 600s 以上，并确认 nginx 的 `/subscribe/` 里有 `proxy_http_version 1.1` + `Connection "upgrade"`。两层任意一层漏配都会卡在这里。

***



# 备选方案

以下是「长期运行部署方案」里主流程未采用、但依然可用的做法。**它们与主流程二选一**，不要混用（尤其 pm2 与 NSSM 服务同时拉起同一进程会报端口占用）。

### 备选 A：全部用 NSSM 注册成 Windows 服务（不用 pm2）

NSSM（Non-Sucking Service Manager）把任意命令行程序包成真正的系统服务：开机自启、无窗口、崩溃自动重启。下载 <https://nssm.cc/download>，把 `win64/nssm.exe` 放进 PATH。

```bat
rem 中继服务
nssm install BilliardsRelay "C:\Program Files\nodejs\node.exe" "tools\local-relay.mjs" --port 18765
nssm set BilliardsRelay AppDirectory "D:\billiards"
nssm set BilliardsRelay AppStdout "D:\billiards\logs\relay.out.log"
nssm set BilliardsRelay AppStderr "D:\billiards\logs\relay.err.log"
nssm set BilliardsRelay AppExit Default Restart
nssm set BilliardsRelay AppRestartDelay 5000
nssm start BilliardsRelay
```

崩溃自愈：`services.msc` → 双击服务 → **恢复** 选项卡 → 第一次/第二次/后续失败都设为「重新启动服务」。

```bat
rem 卸载/重装
nssm stop BilliardsRelay
nssm remove BilliardsRelay confirm
```

> 不要用 NSSM 直接指向 `yarn`（.cmd 批处理，服务化易出问题），统一「node.exe + 脚本」。
> 选这条就不需要 pm2，第 2、3 步整段跳过；静态仍按第 1.4 步用 NSSM 托管 nginx。

### 备选 B：静态服务用 http-server 代替 Nginx

随项目依赖已带 `http-server`，适合内网小游戏、零额外安装：

```bat
nssm install BilliardsWeb "C:\Program Files\nodejs\node.exe" "node_modules\http-server\bin\http-server" "dist" -p 8080 -a 0.0.0.0
nssm set BilliardsWeb AppDirectory "D:\billiards"
nssm set BilliardsWeb AppExit Default Restart
nssm start BilliardsWeb
```

注意 `-a 0.0.0.0`，否则只有本机能访问。

> 局限：http-server 不能做反向代理，所以它**只适用于纯 HTTP 局域网玩法**。需要第 6 步那种「HTTPS 同源代理 `/api/`、`/subscribe/`」时，仍得用 Nginx（或在反向代理里按路径拆分规则）。

### 备选 C：只用任务计划程序拉起两个进程（无第三方守护器）

写 `start_billiards.bat`：

```bat
@echo off
cd /d "D:\billiards"
start "" "C:\Program Files\nodejs\node.exe" tools\local-relay.mjs --port 18765
start "" "D:\nginx\nginx.exe"
```

「任务计划程序」→ 创建任务：

- 触发器：**系统启动时**；
- 操作：启动该 bat；
- 常规：勾「不管用户是否登录都要运行」+「使用最高权限」；
- 设置：勾「如果任务失败，按以下频率重新启动：每 1 分钟」。

> 轻量、零依赖，但守护能力弱于 pm2/NSSM：进程异常退出只能靠任务失败重启兜底。

### 备选 D：排错速查表

| 现象             | 排查                                                                                                                 |
| :------------- | :----------------------------------------------------------------------------------------------------------------- |
| 服务起不来          | 看 `logs/relay.err.log` 或 `pm2 logs`；确认 node.exe 绝对路径、`AppDirectory`/`cwd` 正确                                       |
| 战绩/排行榜丢失       | 工作目录没设成项目根，SQLite 建到别处去了；改 `AppDirectory`/`cwd`                                                                    |
| 别人访问不到         | 防火墙没放行，或静态服务只绑了 `127.0.0.1` 而非 `0.0.0.0`                                                                           |
| 改了中继端口前端连不上    | 端口要前后端一致（`src/network/client/constants.ts` + `tools/patch-lobby-local.mjs` 的 `relayPort`），并重新 `yarn build` + patch |
| yarn 命令在服务里找不到 | 服务里别调 yarn，直接 `node.exe` + 脚本                                                                                      |
| 关掉命令行窗口服务就停    | 说明还在用 `yarn serve:multi` 这种前台模式，改按第 2/3 步守护                                                                        |
