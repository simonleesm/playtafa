# PlayTAFA 线上代码一键拉取并平滑重启脚本
# 当本机推送新代码到 GitHub 后，在服务器管理员 PowerShell 运行：
#   powershell -ExecutionPolicy Bypass -File .\deploy\update-site.ps1

param(
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host '[错误] 请以「管理员身份」运行 PowerShell 后再执行本脚本。' -ForegroundColor Red
  exit 1
}

$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

$logsDir = Join-Path $ProjectRoot 'logs'
if (-not (Test-Path $logsDir)) { New-Item -ItemType Directory -Path $logsDir -Force | Out-Null }

# 1. 自动备份当前 data/studio.json，防止覆盖线上后台编辑过的内容
$studioJson = Join-Path $ProjectRoot 'data\studio.json'
if (Test-Path $studioJson) {
  $bak = Join-Path $logsDir ("studio.json.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
  Copy-Item $studioJson $bak -Force
  Write-Host "[备份] 已备份当前 data\studio.json 至 $bak" -ForegroundColor DarkGray
}

# 检查工作区是否有未提交改动（例如线上后台改了 data/studio.json）
$dirty = git status --porcelain
if ($dirty -and -not $Force) {
  Write-Host '[提示] 检测到服务器本地存在改动（通常来自线上后台编辑 data/studio.json）：' -ForegroundColor Yellow
  Write-Host $dirty
  Write-Host '为避免误覆盖线上最新后台数据，已中止本次拉取。' -ForegroundColor Yellow
  Write-Host '如需以 GitHub 最新版本强制同步，请运行：' -ForegroundColor Cyan
  Write-Host '  powershell -ExecutionPolicy Bypass -File .\deploy\update-site.ps1 -Force' -ForegroundColor Cyan
  exit 1
}

$beforeCaddyHash = ''
$caddyFile = Join-Path $ProjectRoot 'deploy\Caddyfile'
if (Test-Path $caddyFile) { $beforeCaddyHash = (Get-FileHash $caddyFile -Algorithm SHA256).Hash }

Write-Host '[1/3] 正在从 GitHub 拉取最新 main 分支...' -ForegroundColor Yellow
if ($Force) {
  git fetch origin main
  git reset --hard origin/main
} else {
  git pull --ff-only origin main
}
if ($LASTEXITCODE -ne 0) {
  Write-Host '[错误] git 拉取失败，请检查网络连接或仓库状态。' -ForegroundColor Red
  exit 1
}

# 自动同步仓库内置的轻量网页游戏启动器补丁（如 mobile 触控参数修复）
$patchRoot = Join-Path $ProjectRoot 'deploy\webgame-patches'
if (Test-Path $patchRoot) {
  Get-ChildItem -Path $patchRoot -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring($patchRoot.Length).TrimStart('\', '/')
    $dest = Join-Path (Join-Path $ProjectRoot 'uploads\webgames') $rel
    $destDir = Split-Path -Parent $dest
    if (Test-Path $destDir) {
      Copy-Item $_.FullName $dest -Force
      Write-Host "[补丁] 已同步网页游戏启动器：$rel" -ForegroundColor Cyan
    }
  }
}

Write-Host '[2/3] 正在重启 PlayTAFA-Web 服务...' -ForegroundColor Yellow
Stop-ScheduledTask -TaskName 'PlayTAFA-Web' -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
$procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
foreach ($p in $procs) {
  $cl = [string]$p.CommandLine
  if (-not $cl) { continue }
  if (($cl -like '*deploy\run-node.ps1*') -or (($p.Name -ieq 'node.exe') -and ($cl -like '*server\server.js*' -or $cl -like '*server/server.js*'))) {
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  }
}
Start-ScheduledTask -TaskName 'PlayTAFA-Web'

# 如果 Caddyfile 有变更，自动热重载 Caddy
$afterCaddyHash = ''
if (Test-Path $caddyFile) { $afterCaddyHash = (Get-FileHash $caddyFile -Algorithm SHA256).Hash }
if ($beforeCaddyHash -and $afterCaddyHash -and ($beforeCaddyHash -ne $afterCaddyHash)) {
  Write-Host '[2.5/3] 检测到 Caddyfile 已更新，正在重载 Caddy...' -ForegroundColor Yellow
  $caddyExe = Join-Path $ProjectRoot 'deploy\bin\caddy.exe'
  if (Test-Path $caddyExe) {
    $env:XDG_DATA_HOME = Join-Path $ProjectRoot 'deploy\caddy-data'
    $env:XDG_CONFIG_HOME = Join-Path $ProjectRoot 'deploy\caddy-config'
    & $caddyExe reload --config $caddyFile --adapter caddyfile
  }
}

Write-Host '[3/3] 正在验证本地服务健康状态...' -ForegroundColor Yellow
$ok = $false
for ($i = 0; $i -lt 10; $i++) {
  Start-Sleep -Seconds 1
  try {
    $resp = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/robots.txt' -UseBasicParsing -TimeoutSec 3
    if ($resp.StatusCode -eq 200) { $ok = $true; break }
  } catch {}
}

if ($ok) {
  Write-Host '[完成] PlayTAFA 线上代码更新并重启成功！https://www.playtafa.com/' -ForegroundColor Green
} else {
  Write-Host '[警告] 服务重启后未能在 10 秒内响应，请查看 logs\node-stderr.log' -ForegroundColor Red
  exit 1
}
