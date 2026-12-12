param(
  [int]$Port = 9333,
  [string]$Match = "douban.com/group/topic",
  [string]$JsFile = "",
  [string]$Eval = "",
  [int]$WaitMs = 10000
)

# 跑一段页面 JS（通常会触发提交/上传），同时把这段时间里的网络请求记下来。
# 用途：弄清"用户真的点发送时，浏览器到底发了什么"，避免靠猜。
# 只打印 method / url / 请求体长度与前 200 字，不导出 cookie。

$ErrorActionPreference = "Stop"
$base = "http://127.0.0.1:$Port"

function Get-Targets {
  $raw = (Invoke-WebRequest -UseBasicParsing "$base/json/list" -TimeoutSec 8).Content
  $packed = $raw | ConvertFrom-Json
  return @($packed)
}

$pattern = "*" + ($Match.Trim('*')) + "*"
$target = @(Get-Targets) | Where-Object { $_.type -eq 'page' -and ($_.url -like $pattern) } | Select-Object -First 1
if (-not $target) { throw "没有匹配标签页：$Match" }

if ($JsFile) { $Eval = [IO.File]::ReadAllText($JsFile, [Text.Encoding]::UTF8) }

$ws = New-Object System.Net.WebSockets.ClientWebSocket
$ws.Options.KeepAliveInterval = [TimeSpan]::FromSeconds(5)
$ct = [System.Threading.CancellationToken]::None
$ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl, $ct).Wait()

$script:nextId = 0
$script:pending = $null

function Receive-Message {
  if ($null -eq $script:pending) {
    $seg = New-Object byte[] 262144
    $script:pending = $ws.ReceiveAsync([ArraySegment[byte]]$seg, $ct)
    $script:rxSeg = $seg
  }
  if (-not $script:pending.IsCompleted) { return $null }
  $res = $script:pending.Result
  $script:pending = $null
  $text = [Text.Encoding]::UTF8.GetString($script:rxSeg, 0, $res.Count)
  while (-not $res.EndOfMessage) {
    $seg2 = New-Object byte[] 262144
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

[void](Send-Cdp 'Network.enable' @{ maxTotalBufferSize = 50000000 })
[void](Send-Cdp 'Runtime.enable')

$requests = New-Object System.Collections.ArrayList
$status = @{}

# 先跑 JS，再收事件（顺序无所谓：事件在 JS 期间已经在流入）
$expr = "(" + $Eval + ")"
$res = Send-Cdp 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }
$returned = $null
if ($res.result.exceptionDetails) {
  Write-Output ("EXCEPTION " + ($res.result.exceptionDetails | ConvertTo-Json -Depth 6 -Compress))
} else {
  $returned = $res.result.result.value
}

$deadline = (Get-Date).AddMilliseconds($WaitMs)
while ((Get-Date) -lt $deadline) {
  $m = Receive-Message
  if ($null -eq $m) { Start-Sleep -Milliseconds 50; continue }
  if ($m.method -eq 'Network.requestWillBeSent') {
    $r = $m.params.request
    $url = [string]$r.url
    if ($url -like '*douban.com*') {
      [void]$requests.Add([pscustomobject]@{
          id          = $m.params.requestId
          method      = $r.method
          url         = if ($url.Length -gt 120) { $url.Substring(0, 120) } else { $url }
          type        = $m.params.type
          hasPostData = [bool]$r.hasPostData
          postDataLen = if ($r.postData) { ([string]$r.postData).Length } else { 0 }
          postData    = if ($r.postData) { ([string]$r.postData).Substring(0, [Math]::Min(200, ([string]$r.postData).Length)) } else { '' }
          headers     = ($r.headers.PSObject.Properties | Where-Object { $_.Name -match 'Content-Type|X-Requested|Referer' } | ForEach-Object { $_.Name + '=' + ([string]$_.Value).Substring(0, [Math]::Min(60, ([string]$_.Value).Length)) }) -join '; '
        })
    }
  } elseif ($m.method -eq 'Network.responseReceived') {
    $u = [string]$m.params.response.url
    if ($u -like '*douban.com*') { $status[$m.params.requestId] = $m.params.response.status }
  } elseif ($m.method -eq 'Network.loadingFailed') {
    if ($requests.id -contains $m.params.requestId) { $status[$m.params.requestId] = 'FAILED' }
  }
}

$writes = $requests | Where-Object { $_.method -ne 'GET' }
Write-Output "RETURNED:"
Write-Output (($returned | ConvertTo-Json -Depth 6))
Write-Output "WRITES:"
foreach ($w in $writes) {
  $code = $status[$w.id]
  Write-Output ("  {0} {1} [{2}] status={3} hasBody={4} len={5}" -f $w.method, $w.url, $w.type, $code, $w.hasPostData, $w.postDataLen)
  if ($w.postData) { Write-Output ("    body: " + $w.postData) }
  if ($w.headers) { Write-Output ("    hdr : " + $w.headers) }
}
Write-Output ("GETS: " + (@($requests | Where-Object { $_.method -eq 'GET' }).Count))
$ws.Dispose()
