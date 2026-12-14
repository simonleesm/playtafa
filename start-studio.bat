@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 PlayTAFA 工作室官网与统一管理后台...
echo 前台地址: http://127.0.0.1:3000/
echo 管理后台: http://127.0.0.1:3000/admin
echo 按 Ctrl+C 可停止服务
echo.
start "" http://127.0.0.1:3000/admin
node server/server.js
pause
