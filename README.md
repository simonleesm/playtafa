# PlayTAFA · 玩转天美工作室官网与内容发布后台 (`v1.0.0`)

PlayTAFA（谋加班工作室）官方展示网站与零外部依赖的轻量级统一内容管理后台（Studio Console）。

## 功能概览

- **前台全站页面**
  - `index.html`：3D 光学星丝流光 + 发光像素神庙开场加载动画、首屏游戏/影片轮播 Banner、活态动态系统视频卡、自研游戏与项目原型展示、展览与合作伙伴
  - `games.html` / `game.html`：自研游戏作品列表（含视差条带、多维标签筛选）与专题详情页（实机视频、特性介绍、高清截图画廊与安装包下载）
  - `films.html`：动态影像与毕业季短片展示，支持悬停/点按浮现「开启声音 / 全屏播放」及影院灯箱播放
  - `news.html` / `article.html`：工作室动态 / 新闻发布页与长文详情页
  - `profile.html` / `people.html` / `person.html`：工作室简介、团队成员（首字母检索 + 自定义排序）与个人作品档案
  - `seasonal.js`：可扩展季节与节日氛围引擎（内置克制极简「冬日初雪」微雪、页脚 `PlayTAFA` 0px 轮廓积雪与手柄键帽踩雪物理联动）
- **统一内容发布后台（`/admin`）**
  - 覆盖「主页编辑、游戏作品、影片作品、动态/新闻、团队成员、工作室简介、全局与页脚、冬日与节日彩蛋、订阅用户与邮箱提醒、上传资源库、设置与迁云」全部板块
  - 全板块统一拖拽排序 + 底部「先保存草稿 → 再上传发布」两步工作流
  - 零外部 `npm` 依赖（纯 Node.js >= 18 内置模块），支持大体积安装包流式写盘与 SMTP 订阅邮件提醒

## 本地启动

```bash
npm start
# 或直接双击 start-studio.bat
```

- 前台官网：`http://127.0.0.1:3000/`
- 管理后台：`http://127.0.0.1:3000/admin`（首次默认密码 `playtafa2026`，登录后请在「设置与迁云」中修改）

## 目录结构

- `data/studio.json`：全站结构化内容数据（游戏、影片、动态、成员、主页、简介、全局与节日配置）
- `resources/`：静态品牌矢量、中文字体、图片与网页优化版视频资源库（详见 `resources/README.md`）
- `server/`：Node.js 零依赖服务端（`server.js`、`storage.js`、`mailer.js`）
- `uploads/`：后台动态上传素材目录（`server/config.json`、`server/subscribers.json`、`uploads/packages/` 已自动 `.gitignore`，不会上传至 Git 仓库）

## 版本历史

- **`v1.0.0`**（2026-12-14）：PlayTAFA 官网与统一内容发布后台 1.0.0 正式版
