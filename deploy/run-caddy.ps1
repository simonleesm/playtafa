param(
  [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Continue'
Set-Location $ProjectRoot

$logsDir = Join-Path $ProjectRoot 'logs'
$caddyDataDir = Join-Path $ProjectRoot 'deploy\caddy-data'
$caddyConfigDir = Join-Path $ProjectRoot 'deploy\caddy-config'
foreach ($d in @($logsDir, $caddyDataDir, $caddyConfigDir)) {
  if (-not (Test-Path $d)) {
    New-Item -ItemType Directory -Path $d -Force | Out-Null
  }
}

$caddyExe = Join-Path $ProjectRoot 'deploy\bin\caddy.exe'
$caddyFile = Join-Path $ProjectRoot 'deploy\Caddyfile'
if (-not (Test-Path $caddyExe)) {
  throw "未找到 Caddy 可执行文件：$caddyExe"
}
if (-not (Test-Path $caddyFile)) {
  throw "未找到 Caddyfile：$caddyFile"
}

$env:XDG_DATA_HOME = $caddyDataDir
$env:XDG_CONFIG_HOME = $caddyConfigDir

$watchdogLog = Join-Path $logsDir 'caddy-watchdog.log'
$stdoutLog = Join-Path $logsDir 'caddy-stdout.log'
$stderrLog = Join-Path $logsDir 'caddy-stderr.log'

while ($true) {
  $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  Add-Content -Path $watchdogLog -Value "[$ts] 启动 PlayTAFA Caddy 反向代理与 HTTPS 服务" -Encoding UTF8

  if (Test-Path $stdoutLog) { Copy-Item $stdoutLog "$stdoutLog.prev" -Force -ErrorAction SilentlyContinue }
  if (Test-Path $stderrLog) { Copy-Item $stderrLog "$stderrLog.prev" -Force -ErrorAction SilentlyContinue }

  try {
    $proc = Start-Process -FilePath $caddyExe `
      -ArgumentList @('run', '--config', "`"$caddyFile`"", '--adapter', 'caddyfile') `
      -WorkingDirectory $ProjectRoot `
      -NoNewWindow `
      -PassThru `
      -Wait `
      -RedirectStandardOutput $stdoutLog `
      -RedirectStandardError $stderrLog
    $code = $proc.ExitCode
  } catch {
    $code = -1
    Add-Content -Path $watchdogLog -Value "[$ts] Caddy 启动异常：$($_.Exception.Message)" -Encoding UTF8
  }

  $tsEnd = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  Add-Content -Path $watchdogLog -Value "[$tsEnd] Caddy 进程退出（ExitCode=$code），3 秒后自动重启..." -Encoding UTF8
  Start-Sleep -Seconds 3
}
