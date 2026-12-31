# PlayTAFA Windows 10 云服务器一键部署脚本（www.playtafa.com）
# 请以「管理员身份」打开 PowerShell 后执行：
#   powershell -ExecutionPolicy Bypass -File .\deploy\setup-windows-server.ps1

$ErrorActionPreference = 'Stop'

# 1. 校验管理员权限
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host '[错误] 请以「管理员身份」运行 PowerShell 后再执行本脚本。' -ForegroundColor Red
  exit 1
}

$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot
Write-Host ''
Write-Host '======================================================' -ForegroundColor Cyan
Write-Host '  PlayTAFA 官网 Windows 10 一键部署（www.playtafa.com）' -ForegroundColor Cyan
Write-Host '======================================================' -ForegroundColor Cyan
Write-Host "项目目录：$ProjectRoot"

# 2. 检查 Node.js >= 18
function Find-NodeExe {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -and (Test-Path $cmd.Source)) { return $cmd.Source }
  foreach ($p in @('C:\Program Files\nodejs\node.exe', 'C:\Program Files (x86)\nodejs\node.exe')) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

$nodeExe = Find-NodeExe
if (-not $nodeExe) {
  Write-Host '[错误] 未检测到 Node.js，请先下载安装 Node.js 20 LTS：https://nodejs.org/' -ForegroundColor Red
  exit 1
}
$nodeVerRaw = (& $nodeExe -v).Trim()
$nodeMajor = [int]($nodeVerRaw.TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 18) {
  Write-Host "[错误] 当前 Node.js 版本为 $nodeVerRaw，需要 Node.js 18 或以上版本。" -ForegroundColor Red
  exit 1
}
Write-Host "[1/6] Node.js 检查通过：$nodeVerRaw ($nodeExe)" -ForegroundColor Green

# 3. 创建必要目录
$dirs = @(
  (Join-Path $ProjectRoot 'logs'),
  (Join-Path $ProjectRoot 'uploads\packages'),
  (Join-Path $ProjectRoot 'deploy\bin'),
  (Join-Path $ProjectRoot 'deploy\caddy-data'),
  (Join-Path $ProjectRoot 'deploy\caddy-config')
)
foreach ($d in $dirs) {
  if (-not (Test-Path $d)) {
    New-Item -ItemType Directory -Path $d -Force | Out-Null
  }
}

# 4. 放行 Windows 防火墙 80 与 443 入站端口
Write-Host '[2/6] 配置 Windows 防火墙入站规则（TCP 80 / 443）...' -ForegroundColor Yellow
$fwRules = @(
  @{ Name = 'PlayTAFA-HTTP-80'; Port = 80; Display = 'PlayTAFA Web HTTP (80)' },
  @{ Name = 'PlayTAFA-HTTPS-443'; Port = 443; Display = 'PlayTAFA Web HTTPS (443)' }
)
foreach ($r in $fwRules) {
  $exists = Get-NetFirewallRule -Name $r.Name -ErrorAction SilentlyContinue
  if (-not $exists) {
    New-NetFirewallRule -Name $r.Name -DisplayName $r.Display -Direction Inbound -Action Allow -Protocol TCP -LocalPort $r.Port | Out-Null
    Write-Host "      已新建防火墙规则：$($r.Display)"
  } else {
    Enable-NetFirewallRule -Name $r.Name | Out-Null
    Write-Host "      已确认防火墙规则启用：$($r.Display)"
  }
}
Write-Host '      提示：请同时确认联通云控制台「安全组」入方向已放行 TCP 80 和 443。' -ForegroundColor DarkGray

# 5. 下载或验证 Caddy (Windows amd64)
$caddyExe = Join-Path $ProjectRoot 'deploy\bin\caddy.exe'
$caddyFile = Join-Path $ProjectRoot 'deploy\Caddyfile'
if (-not (Test-Path $caddyExe)) {
  Write-Host '[3/6] 正在下载 Caddy (Windows 64 位) 用于自动配置免费 HTTPS...' -ForegroundColor Yellow
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $tmpCaddy = "$caddyExe.downloading"
  try {
    Invoke-WebRequest -Uri 'https://caddyserver.com/api/download?os=windows&arch=amd64' -OutFile $tmpCaddy -UseBasicParsing -TimeoutSec 180
    if ((Get-Item $tmpCaddy).Length -lt 5000000) {
      throw '下载文件体积异常，可能被网络中断'
    }
    Move-Item -Path $tmpCaddy -Destination $caddyExe -Force
    Write-Host "      Caddy 下载完成：$caddyExe" -ForegroundColor Green
  } catch {
    if (Test-Path $tmpCaddy) { Remove-Item $tmpCaddy -Force -ErrorAction SilentlyContinue }
    Write-Host "[错误] 自动下载 Caddy 失败：$($_.Exception.Message)" -ForegroundColor Red
    Write-Host '       请手动访问 https://caddyserver.com/download 下载 Windows amd64 版 caddy.exe，' -ForegroundColor Yellow
    Write-Host "       放到 $caddyExe 后重新运行本脚本。" -ForegroundColor Yellow
    exit 1
  }
} else {
  Write-Host "[3/6] 已检测到本地 Caddy：$caddyExe" -ForegroundColor Green
}

# 校验 Caddyfile
Write-Host '[4/6] 校验 deploy\Caddyfile 语法...' -ForegroundColor Yellow
$env:XDG_DATA_HOME = Join-Path $ProjectRoot 'deploy\caddy-data'
$env:XDG_CONFIG_HOME = Join-Path $ProjectRoot 'deploy\caddy-config'
& $caddyExe validate --config $caddyFile --adapter caddyfile
if ($LASTEXITCODE -ne 0) {
  Write-Host '[错误] Caddyfile 语法校验未通过，请检查 deploy\Caddyfile。' -ForegroundColor Red
  exit 1
}
Write-Host '      Caddyfile 校验通过。' -ForegroundColor Green

# 6. 停止旧任务与旧进程
function Stop-PlayTafaServices {
  foreach ($taskName in @('PlayTAFA-Caddy', 'PlayTAFA-Web')) {
    $t = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    if ($t) {
      Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    }
  }
  Start-Sleep -Seconds 1
  # 清理可能残留的旧进程（仅精确匹配本项目的脚本与程序路径）
  $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
  foreach ($p in $procs) {
    $cl = [string]$p.CommandLine
    if (-not $cl) { continue }
    $isOwnRunScript = ($cl -like '*deploy\run-node.ps1*') -or ($cl -like '*deploy\run-caddy.ps1*')
    $isOwnNode = ($p.Name -ieq 'node.exe') -and ($cl -like '*server\server.js*' -or $cl -like '*server/server.js*')
    $isOwnCaddy = ($p.Name -ieq 'caddy.exe') -and ($cl -like '*deploy\Caddyfile*')
    if ($isOwnRunScript -or $isOwnNode -or $isOwnCaddy) {
      Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
    }
  }
}

Write-Host '[5/6] 注册 Windows 开机自启常驻服务（PlayTAFA-Web & PlayTAFA-Caddy）...' -ForegroundColor Yellow
Stop-PlayTafaServices

$runNodeScript = Join-Path $ProjectRoot 'deploy\run-node.ps1'
$runCaddyScript = Join-Path $ProjectRoot 'deploy\run-caddy.ps1'

$psExe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -ExecutionTimeLimit (New-TimeSpan -Seconds 0) `
  -MultipleInstances IgnoreNew `
  -RestartCount 999 `
  -RestartInterval (New-TimeSpan -Minutes 1)

$nodeAction = New-ScheduledTaskAction -Execute $psExe `
  -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runNodeScript`" -ProjectRoot `"$ProjectRoot`"" `
  -WorkingDirectory $ProjectRoot
Register-ScheduledTask -TaskName 'PlayTAFA-Web' -Action $nodeAction -Trigger $trigger -Principal $principal -Settings $settings -Description 'PlayTAFA 官网 Node.js 服务 (127.0.0.1:3000)' -Force | Out-Null

$caddyAction = New-ScheduledTaskAction -Execute $psExe `
  -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runCaddyScript`" -ProjectRoot `"$ProjectRoot`"" `
  -WorkingDirectory $ProjectRoot
Register-ScheduledTask -TaskName 'PlayTAFA-Caddy' -Action $caddyAction -Trigger $trigger -Principal $principal -Settings $settings -Description 'PlayTAFA 官网 Caddy 反向代理与自动 HTTPS (www.playtafa.com)' -Force | Out-Null

# 启动两个服务
Start-ScheduledTask -TaskName 'PlayTAFA-Web'
Start-Sleep -Seconds 2
Start-ScheduledTask -TaskName 'PlayTAFA-Caddy'

# 7. 本地健康检查
Write-Host '[6/6] 正在检查本地服务健康状态...' -ForegroundColor Yellow
$healthy = $false
for ($i = 0; $i -lt 10; $i++) {
  Start-Sleep -Seconds 1
  try {
    $resp = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/robots.txt' -UseBasicParsing -TimeoutSec 3
    if ($resp.StatusCode -eq 200) {
      $healthy = $true
      break
    }
  } catch {}
}

if (-not $healthy) {
  Write-Host '[警告] 本地 127.0.0.1:3000 尚未响应，请查看日志：logs\node-stderr.log' -ForegroundColor Red
  exit 1
}

$pkgDir = Join-Path $ProjectRoot 'uploads\packages'
$pkgCount = (Get-ChildItem -Path $pkgDir -File -ErrorAction SilentlyContinue | Measure-Object).Count

Write-Host ''
Write-Host '======================================================' -ForegroundColor Green
Write-Host '  PlayTAFA 官网与 Caddy HTTPS 服务已启动并设为开机自启！' -ForegroundColor Green
Write-Host '======================================================' -ForegroundColor Green
Write-Host '  正式官网：  https://www.playtafa.com/'
Write-Host '  管理后台：  https://www.playtafa.com/admin'
Write-Host '  站点地图：  https://www.playtafa.com/sitemap.xml'
Write-Host '  首次访问前请等待约 15–30 秒，让 Caddy 完成免费 HTTPS 证书签发。'
Write-Host ''
Write-Host '  [重要提醒 1] 登录后请立即在后台「设置与迁云」修改默认密码 playtafa2026！' -ForegroundColor Yellow
if ($pkgCount -eq 0) {
  Write-Host "  [重要提醒 2] 检测到 $pkgDir 当前为空，记得把本机的 .exe/.apk 游戏安装包复制进来。" -ForegroundColor Yellow
} else {
  Write-Host "  [安装包检测] 已检测到 $pkgCount 个安装包文件位于 $pkgDir。" -ForegroundColor Cyan
}
Write-Host '======================================================' -ForegroundColor Green
