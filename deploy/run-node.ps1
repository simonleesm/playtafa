param(
  [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Continue'
Set-Location $ProjectRoot

$logsDir = Join-Path $ProjectRoot 'logs'
if (-not (Test-Path $logsDir)) {
  New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
}

function Resolve-NodeExe {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -and (Test-Path $cmd.Source)) {
    return $cmd.Source
  }
  $candidates = @(
    'C:\Program Files\nodejs\node.exe',
    'C:\Program Files (x86)\nodejs\node.exe'
  )
  foreach ($p in $candidates) {
    if (Test-Path $p) { return $p }
  }
  throw '未找到 node.exe，请先安装 Node.js 20 LTS（https://nodejs.org/）'
}

$nodeExe = Resolve-NodeExe
$env:HOST = '127.0.0.1'
$env:PORT = '3000'
$env:SITE_ORIGIN = 'https://www.playtafa.com'
$env:NODE_ENV = 'production'

$watchdogLog = Join-Path $logsDir 'node-watchdog.log'
$stdoutLog = Join-Path $logsDir 'node-stdout.log'
$stderrLog = Join-Path $logsDir 'node-stderr.log'
$serverEntry = Join-Path $ProjectRoot 'server\server.js'

while ($true) {
  $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  Add-Content -Path $watchdogLog -Value "[$ts] 启动 PlayTAFA Node 服务 ($nodeExe $serverEntry)" -Encoding UTF8

  if (Test-Path $stdoutLog) { Copy-Item $stdoutLog "$stdoutLog.prev" -Force -ErrorAction SilentlyContinue }
  if (Test-Path $stderrLog) { Copy-Item $stderrLog "$stderrLog.prev" -Force -ErrorAction SilentlyContinue }

  try {
    $proc = Start-Process -FilePath $nodeExe `
      -ArgumentList @("`"$serverEntry`"") `
      -WorkingDirectory $ProjectRoot `
      -NoNewWindow `
      -PassThru `
      -Wait `
      -RedirectStandardOutput $stdoutLog `
      -RedirectStandardError $stderrLog
    $code = $proc.ExitCode
  } catch {
    $code = -1
    Add-Content -Path $watchdogLog -Value "[$ts] 启动异常：$($_.Exception.Message)" -Encoding UTF8
  }

  $tsEnd = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  Add-Content -Path $watchdogLog -Value "[$tsEnd] Node 进程退出（ExitCode=$code），3 秒后自动重启..." -Encoding UTF8
  Start-Sleep -Seconds 3
}
