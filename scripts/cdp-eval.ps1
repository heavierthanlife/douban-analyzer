param(
  [int]$Port = 9333,
  [string]$Url = "",
  [string]$Match = "",
  [string]$Eval = "document.title",
  [string]$EvalFile = "",
  [int]$WaitMs = 2500,
  [switch]$NewTab
)

# 通用 CDP 小工具：连上（或新开）一个标签页，跑一段 JS，把返回值打印成 JSON。
# 用途：让「用户已登录的那个 Chrome」替我访问需要登录的站点，
# 例如 GitHub 的私有仓库页面 / 产物下载链接，无需任何 token。

$ErrorActionPreference = "Stop"
$base = "http://127.0.0.1:$Port"

function Get-Targets {
  # 注意：直接把数组管进 Where-Object 在某些 PS 5.1 上会整锅传下去，
  # 这里先物化成数组，调用方拿到的一定是逐元素迭代。
  $raw = (Invoke-WebRequest -UseBasicParsing "$base/json/list" -TimeoutSec 8).Content
  # PS 5.1 的 ConvertFrom-Json 把整个数组当成一个对象吐出来，必须先落变量再展开，
  # 否则后面 Where-Object 会把整锅数组当成一个元素传下去（连 WebSocket 都建不起来）。
  $packed = $raw | ConvertFrom-Json
  return @($packed)
}

$target = $null
if ($Url) {
  # 新开一个标签页（Chrome 要求 PUT）
  try {
    $created = (Invoke-WebRequest -UseBasicParsing -Method Put "$base/json/new?$([uri]::EscapeDataString($Url))" -TimeoutSec 10).Content | ConvertFrom-Json
    $target = $created
  } catch {
    # 老版本可以直接 GET
    $created = (Invoke-WebRequest -UseBasicParsing "$base/json/new?$([uri]::EscapeDataString($Url))" -TimeoutSec 10).Content | ConvertFrom-Json
    $target = $created
  }
  Start-Sleep -Milliseconds $WaitMs
  if ($target.id) {
    $id = $target.id
    $target = @(Get-Targets) | Where-Object { $_.id -eq $id } | Select-Object -First 1
  }
}

if (-not $target) {
  $pattern = if ($Match) { "*" + ($Match.Trim('*')) + "*" } else { "*" }
  $target = @(Get-Targets) | Where-Object { $_.type -eq 'page' -and ($_.url -like $pattern) } | Select-Object -First 1
}
if (-not $target) { throw "没有可用标签页（Match=$Match Url=$Url）" }

$ws = New-Object System.Net.WebSockets.ClientWebSocket
$ws.Options.KeepAliveInterval = [TimeSpan]::FromSeconds(5)
$ct = [System.Threading.CancellationToken]::None
$ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl, $ct).Wait()

$script:nextId = 0
$script:pending = $null
$script:rxBuf = New-Object byte[] 262144

function Receive-Message {
  if ($null -eq $script:pending) {
    $seg = New-Object byte[] 65536
    $script:pending = $ws.ReceiveAsync([ArraySegment[byte]]$seg, $ct)
    $script:rxSeg = $seg
  }
  if (-not $script:pending.IsCompleted) { return $null }
  $res = $script:pending.Result
  $script:pending = $null
  $text = [Text.Encoding]::UTF8.GetString($script:rxSeg, 0, $res.Count)
  while (-not $res.EndOfMessage) {
    $seg2 = New-Object byte[] 65536
    $res2 = $ws.ReceiveAsync([ArraySegment[byte]]$seg2, $ct)
    $res2.Wait()
    $res = $res2.Result
    $text += [Text.Encoding]::UTF8.GetString($seg2, 0, $res.Count)
  }
  return ($text | ConvertFrom-Json)
}

function Send-Cdp {
  param([string]$Method, [hashtable]$Params = @{})
  $script:nextId++
  $id = $script:nextId
  $msg = @{ id = $id; method = $Method; params = $Params } | ConvertTo-Json -Depth 10 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
  $ws.SendAsync([ArraySegment[byte]]$bytes, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()
  $deadline = (Get-Date).AddSeconds(25)
  while ((Get-Date) -lt $deadline) {
    $m = Receive-Message
    if ($null -eq $m) { Start-Sleep -Milliseconds 30; continue }
    if ($m.id -eq $id) { return $m }
  }
  throw "CDP 超时：$Method"
}

# 复杂脚本走文件：省掉 PowerShell 参数里的引号地狱，也方便复用
if ($EvalFile) {
  $Eval = [IO.File]::ReadAllText($EvalFile, [Text.Encoding]::UTF8)
}

[void](Send-Cdp 'Runtime.enable')

$expr = @"
(async () => {
  try { return await (async () => { return ($Eval); })(); }
  catch (e) { return { __error: String(e) }; }
})()
"@

$res = Send-Cdp 'Runtime.evaluate' @{
  expression          = $expr
  awaitPromise        = $true
  returnByValue       = $true
  userGesture         = $false
}

$payload = $res.result
if ($payload.exceptionDetails) {
  Write-Output ("EXCEPTION " + ($payload.exceptionDetails | ConvertTo-Json -Depth 6 -Compress))
} else {
  $val = $payload.result.value
  if ($null -eq $val) { Write-Output "NULL" }
  else { Write-Output ($val | ConvertTo-Json -Depth 8) }
}

Write-Output ("URL " + $target.url)
$ws.Dispose()
