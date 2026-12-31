# PlayTAFA Windows 10 云服务器部署指南（www.playtafa.com）

本指南适用于你的联通云 **Windows 10 专业版** 服务器（公网 IP：`60.28.213.208`，正式域名：`www.playtafa.com`）。

> **重要提醒**：请留意云服务器到期时间并及时续费，避免到期停机导致网站无法访问。

---

## 一、部署前准备（在你本机浏览器操作，约 3 分钟）

### 1. 配置域名 DNS 解析
前往你的域名服务商解析控制台，为 `playtafa.com` 添加以下两条 **A 记录**：

| 主机记录 | 记录类型 | 记录值 | TTL |
| :--- | :--- | :--- | :--- |
| `@` | A | `60.28.213.208` | 600（默认） |
| `www` | A | `60.28.213.208` | 600（默认） |

> 等待 1–5 分钟后，在本机终端运行 `ping www.playtafa.com` 若返回 `60.28.213.208` 即表示解析生效。

### 2. 放行联通云安全组端口
打开联通云控制台 → 服务器 `ecs-wb7U` → **「安全组」** → 入方向规则，确保已放行：
- **TCP `80`**（来源 `0.0.0.0/0`，用于 HTTP 自动跳转及免费 HTTPS 证书签发）
- **TCP `443`**（来源 `0.0.0.0/0`，用于 HTTPS 正式访问）
- **无需对外放行 `3000` 端口**（Node 仅监听本机 `127.0.0.1:3000`，由 Caddy 反向代理，更安全）

---

## 二、远程登录服务器并拉取代码

1. 在你本机按 `Win + R`，输入 `mstsc` 回车，连接 **`60.28.213.208`** 登录服务器。
2. 如 1TB SSD 数据盘尚未分配盘符：右键开始菜单 → **磁盘管理** → 初始化磁盘并新建简单卷（建议分配为 `D:` 盘）。
3. 在服务器上安装两个基础软件（均一路默认下一步即可）：
   - **Node.js 20 LTS**：https://nodejs.org/
   - **Git for Windows**：https://git-scm.com/downloads/win
4. 打开 **PowerShell（以管理员身份运行）**，拉取网站仓库到 `D:\playtafa`：
   ```powershell
   git clone https://github.com/simonleesm/playtafa.git D:\playtafa
   ```
5. **拷贝游戏安装包**：
   - 大体积 `.exe` / `.apk` 安装包未提交到 Git 仓库。
   - 通过远程桌面直接复制你本机 `d:\playtafa\uploads\packages\` 里的全部安装包文件，粘贴到服务器的 `D:\playtafa\uploads\packages\`（若目录不存在请先新建，或等运行完下一步脚本后粘贴进去即可）。

---

## 三、一键启动常驻服务与免费 HTTPS

在服务器上的 **管理员 PowerShell** 中运行：

```powershell
cd D:\playtafa
powershell -ExecutionPolicy Bypass -File .\deploy\setup-windows-server.ps1
```

该脚本会自动完成以下全部工作：
1. 检查 Node.js 环境并创建 `logs/`、`uploads/packages/` 目录；
2. 自动放行 Windows Defender 防火墙入站 **TCP 80 / 443** 端口；
3. 自动下载 **Caddy（Windows 64 位）** 到 `deploy\bin\caddy.exe` 并校验 `deploy\Caddyfile`；
   - 如果服务器访问 Caddy 官网下载较慢，可手动下载 Windows amd64 版 `caddy.exe` 放到 `D:\playtafa\deploy\bin\caddy.exe` 后重新运行脚本。
4. 注册两个 **Windows 开机自启计划任务**（`SYSTEM` 身份运行，服务器重启后无需远程登录桌面也会自动拉起，崩溃自动 3 秒内重启）：
   - `PlayTAFA-Web`：运行 `node server/server.js`（监听 `127.0.0.1:3000`，强制 `SITE_ORIGIN=https://www.playtafa.com`）
   - `PlayTAFA-Caddy`：运行 Caddy，自动为 `www.playtafa.com` 和 `playtafa.com` 签发并续签免费 HTTPS 证书，且自动将 `playtafa.com` 301 跳转到 `https://www.playtafa.com`
5. 立即启动两个服务并进行本地健康检查。

等待约 15–30 秒待 Caddy 签发完 HTTPS 证书后，在浏览器打开：
- 官网首页：https://www.playtafa.com/
- 内容后台：https://www.playtafa.com/admin
- 站点地图：https://www.playtafa.com/sitemap.xml

---

## 四、上线后必做安全检查

1. **立即修改后台密码**：打开 https://www.playtafa.com/admin ，用初始密码 `playtafa2026` 登录后，进入左侧「设置与迁云」立刻改为高强度密码。
2. **核对 ICP 备案号**：滚到页脚确认 `津ICP备2026021512号` 正常显示并可跳转至工信部网站。
3. **提交搜索引擎收录**：
   - 百度搜索资源平台：https://ziyuan.baidu.com/
   - Bing 站长工具：https://www.bing.com/webmasters/
   - 验证 `https://www.playtafa.com` 所有权后，提交站点地图：`https://www.playtafa.com/sitemap.xml`

---

## 五、以后如何一键更新线上网站？

当你在本机电脑改完代码并推送到 GitHub 后，只需在服务器的管理员 PowerShell 执行：

```powershell
cd D:\playtafa
powershell -ExecutionPolicy Bypass -File .\deploy\update-site.ps1
```

脚本会自动拉取最新 `main` 代码并平滑重启 `PlayTAFA-Web`（不会覆盖服务器本地的 `server/config.json` 密码、`uploads/packages/` 安装包和 SSL 证书）。
> 注意：如果你平时已经在**线上后台**修改过 `data/studio.json`，拉取前请留意脚本提示，避免本地旧 `studio.json` 覆盖线上最新内容。

---

## 常用排查命令

```powershell
# 查看后台运行状态
Get-ScheduledTask -TaskName "PlayTAFA-*" | Select-Object TaskName, State

# 查看 Node 与 Caddy 运行日志
Get-Content D:\playtafa\logs\node-stderr.log -Tail 50
Get-Content D:\playtafa\logs\caddy-stderr.log -Tail 50

# 手动重启服务
Stop-ScheduledTask -TaskName "PlayTAFA-Web"; Start-ScheduledTask -TaskName "PlayTAFA-Web"
Stop-ScheduledTask -TaskName "PlayTAFA-Caddy"; Start-ScheduledTask -TaskName "PlayTAFA-Caddy"
```
