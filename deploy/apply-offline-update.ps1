# PlayTAFA 离线压缩包一键更新与平滑重启脚本
# 适用场景：服务器访问 GitHub 较慢，或需要同步 .gitignore 中的网页游戏包/客户端安装包
# 使用方法：将本机 deploy\bin\ 下的压缩包复制到服务器 E:\playtafa\deploy\bin\ 后，
# 在服务器「管理员 PowerShell」中执行：
#   cd E:\playtafa
#   powershell -ExecutionPolicy Bypass -File .\deploy\apply-offline-update.ps1
# 如需指定单个压缩包路径，也可传参：
#   powershell -ExecutionPolicy Bypass -File .\deploy\apply-offline-update.ps1 -ZipPaths "E:\playtafa\deploy\bin\playtafa-site-final.zip"

param(
  [string[]]$ZipPaths,
  [switch]$KeepServerStudioJson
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

# 1. 自动发现待解压的更新包（按顺序：核心站点包 -> 网页游戏包 -> 客户端安装包）
$targets = @()
if ($ZipPaths -and $ZipPaths.Count -gt 0) {
  foreach ($zp in $ZipPaths) {
    if (-not (Test-Path $zp)) {
      Write-Host "[错误] 未找到指定的压缩包：$zp" -ForegroundColor Red
      exit 1
    }
    $targets += (Resolve-Path $zp).Path
  }
} else {
  $binDir = Join-Path $ProjectRoot 'deploy\bin'
  $candidates = @(
    'playtafa-site-final.zip',
    'playtafa-webgames-final.zip',
    'playtafa-packages-final.zip',
    'playtafa-hotfix.zip'
  )
  foreach ($name in $candidates) {
    $full = Join-Path $binDir $name
    if (Test-Path $full) { $targets += $full }
  }
}

if ($targets.Count -eq 0) {
  Write-Host '[错误] 未在 deploy\bin\ 下发现任何更新包（playtafa-site-final.zip / playtafa-webgames-final.zip / playtafa-packages-final.zip）。' -ForegroundColor Red
  exit 1
}

Write-Host '[准备] 检测到以下待应用更新包：' -ForegroundColor Cyan
foreach ($t in $targets) {
  $mb = [math]::Round((Get-Item $t).Length / 1MB, 1)
  Write-Host ("  - {0} ({1} MB)" -f (Split-Path -Leaf $t), $mb) -ForegroundColor White
}

# 2. 备份当前 data\studio.json 及关键配置哈希
$studioJson = Join-Path $ProjectRoot 'data\studio.json'
$studioBackup = ''
if (Test-Path $studioJson) {
  $studioBackup = Join-Path $logsDir ("studio.json.bak-" + (Get-Date -Format 'yyyyMMdd-HHmmss'))
  Copy-Item $studioJson $studioBackup -Force
  Write-Host "[备份] 已备份当前 data\studio.json 至 $studioBackup" -ForegroundColor DarkGray
}

$beforeCaddyHash = ''
$caddyFile = Join-Path $ProjectRoot 'deploy\Caddyfile'
if (Test-Path $caddyFile) { $beforeCaddyHash = (Get-FileHash $caddyFile -Algorithm SHA256).Hash }

# 3. 停止 Node 进程（避免文件占用）
Write-Host '[1/4] 正在暂停 PlayTAFA-Web 服务...' -ForegroundColor Yellow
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

# 4. 安全解压覆盖（保护服务器密码、订阅列表与 Caddy 证书）
Write-Host '[2/4] 正在解压更新包（自动保护密码/订阅数据/HTTPS 证书）...' -ForegroundColor Yellow
Add-Type -AssemblyName System.IO.Compression.FileSystem

$protectedPatterns = @(
  'server/config.json',
  'server/subscribers.json',
  'server/analytics/',
  'deploy/caddy-data/',
  'deploy/caddy-config/',
  'logs/'
)

foreach ($zipPath in $targets) {
  Write-Host ("  -> 正在解压 {0} ..." -f (Split-Path -Leaf $zipPath)) -ForegroundColor Gray
  $archive = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
  try {
    foreach ($entry in $archive.Entries) {
      $rel = $entry.FullName -replace '\\', '/'
      if ([string]::IsNullOrWhiteSpace($rel)) { continue }

      $skip = $false
      foreach ($pat in $protectedPatterns) {
        if ($rel -ieq $pat -or $rel.StartsWith($pat, [System.StringComparison]::OrdinalIgnoreCase)) {
          $skip = $true
          break
        }
      }
      if ($skip) { continue }

      $destPath = Join-Path $ProjectRoot ($rel -replace '/', '\')
      if ($rel.EndsWith('/')) {
        if (-not (Test-Path $destPath)) { New-Item -ItemType Directory -Path $destPath -Force | Out-Null }
        continue
      }

      # 正在运行中的 caddy.exe 如已存在且被占用，跳过覆盖避免报错
      if ($rel -ieq 'deploy/bin/caddy.exe' -and (Test-Path $destPath)) { continue }

      $destDir = Split-Path -Parent $destPath
      if (-not (Test-Path $destDir)) { New-Item -ItemType Directory -Path $destDir -Force | Out-Null }
      [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destPath, $true)
    }
  } finally {
    $archive.Dispose()
  }
}

if ($KeepServerStudioJson -and $studioBackup -and (Test-Path $studioBackup)) {
  Copy-Item $studioBackup $studioJson -Force
  Write-Host '[保留] 已按 -KeepServerStudioJson 参数恢复服务器原有 data\studio.json' -ForegroundColor Cyan
}

# 5. 重启服务并按需热重载 Caddy
Write-Host '[3/4] 正在重启 PlayTAFA-Web 服务...' -ForegroundColor Yellow
Start-ScheduledTask -TaskName 'PlayTAFA-Web'

$afterCaddyHash = ''
if (Test-Path $caddyFile) { $afterCaddyHash = (Get-FileHash $caddyFile -Algorithm SHA256).Hash }
if ($beforeCaddyHash -and $afterCaddyHash -and ($beforeCaddyHash -ne $afterCaddyHash)) {
  Write-Host '[3.5/4] 检测到 Caddyfile 有更新，正在热重载 Caddy...' -ForegroundColor Yellow
  $caddyExe = Join-Path $ProjectRoot 'deploy\bin\caddy.exe'
  if (Test-Path $caddyExe) {
    $env:XDG_DATA_HOME = Join-Path $ProjectRoot 'deploy\caddy-data'
    $env:XDG_CONFIG_HOME = Join-Path $ProjectRoot 'deploy\caddy-config'
    & $caddyExe reload --config $caddyFile --adapter caddyfile
  }
}

# 6. 本地全链路健康自检
Write-Host '[4/4] 正在验证网站、后台与网页即玩接口...' -ForegroundColor Yellow
$ok = $false
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Seconds 1
  try {
    $r1 = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/robots.txt' -UseBasicParsing -TimeoutSec 3
    $r2 = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/play.html' -UseBasicParsing -TimeoutSec 3
    $r3 = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/admin' -UseBasicParsing -TimeoutSec 3
    if ($r1.StatusCode -eq 200 -and $r2.StatusCode -eq 200 -and $r3.StatusCode -eq 200) {
      $ok = $true
      break
    }
  } catch {}
}

if ($ok) {
  Write-Host '[完成] PlayTAFA 最终版已更新并运行正常！' -ForegroundColor Green
  Write-Host '  - 官网首页：http://127.0.0.1:3000/ （公网：https://www.playtafa.com/）' -ForegroundColor Green
  Write-Host '  - 内容后台：http://127.0.0.1:3000/admin' -ForegroundColor Green
  try {
    $m = Invoke-RestMethod -Uri 'http://127.0.0.1:3000/api/webgames/tianmei-duel/manifest' -TimeoutSec 3
    if ($m.webPlay -and $m.webPlay.enabled) {
      Write-Host ("  - 网页即玩自检通过：天美对决 {0}" -f $m.webPlay.version) -ForegroundColor Green
    }
  } catch {}
} else {
  Write-Host '[警告] 服务重启后未在 12 秒内就绪，请查看 logs\node-stderr.log' -ForegroundColor Red
  exit 1
}
