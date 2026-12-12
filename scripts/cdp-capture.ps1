param(
  [string]$ImagePath = "",
  [int]$Port = 9333,
  [string]$OutFile = "$env:USERPROFILE\Desktop\cdp-capture.json",
  [switch]$List,
  [switch]$DumpOnly,
  [string]$Eval = ""
)

$ErrorActionPreference = "Stop"
$base = "http://127.0.0.1:$Port"

function Get-Targets {
  (Invoke-WebRequest -UseBasicParsing "$base/json/list" -TimeoutSec 8).Content | ConvertFrom-Json
}

if ($List) {
  Get-Targets | Where-Object { $_.type -eq 'page' } | ForEach-Object {
    Write-Output ("PAGE " + $_.id + " :: " + $_.title + " :: " + $_.url)
  }
  return
}

$targets = Get-Targets
$target = $targets | Where-Object { $_.type -eq 'page' -and $_.url -like '*douban.com/group/topic*' } | Select-Object -First 1
if (-not $target) { throw "没找到豆瓣帖子页 target（先把端口上的帖子页打开）" }

$ws = New-Object System.Net.WebSockets.ClientWebSocket
$ws.Options.KeepAliveInterval = [TimeSpan]::FromSeconds(5)
$ct = [System.Threading.CancellationToken]::None
$ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl, $ct).Wait()

$script:nextId = 0
$script:events = New-Object System.Collections.ArrayList

# 一条 CDP 消息就是一个完整的 WebSocket 消息。
# 关键点：ReceiveAsync 不能超时后重复发起（会抛「已有挂起操作」），
# 所以这里保存「挂起的 task」轮询等待，绝不重复调用。
$script:pending = $null
$script:rxBuf = New-Object byte[] 262144
$script:rxMs = New-Object System.IO.MemoryStream

function Receive-Message {
  param([int]$TimeoutMs = 10000)
  $deadline = (Get-Date).AddMilliseconds($TimeoutMs)
  while ($true) {
    if ($null -eq $script:pending) {
      $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$script:rxBuf)
      $script:pending = $ws.ReceiveAsync($seg, $ct)
    }
    if ($script:pending.IsCompleted) {
      $task = $script:pending
      $script:pending = $null
      if ($task.IsFaulted) { return $null }
      if ($task.Result.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) { return $null }
      $script:rxMs.Write($script:rxBuf, 0, $task.Result.Count)
      $event = $task.Result  # 保留分片标记
      if (-not $event.EndOfMessage) { continue }
      $text = [System.Text.Encoding]::UTF8.GetString($script:rxMs.ToArray())
      $script:rxMs.SetLength(0) | Out-Null
      if (-not $text.Trim()) { continue }
      try { return ($text | ConvertFrom-Json) } catch { continue }
    }
    if ((Get-Date) -gt $deadline) { return $null }
    Start-Sleep -Milliseconds 50
  }
}

function Send-Cdp {
  param([string]$Method, [hashtable]$Params = @{})
  $script:nextId++
  $id = $script:nextId
  $msg = @{ id = $id; method = $Method; params = $Params } | ConvertTo-Json -Depth 12 -Compress
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($msg)
  $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)
  $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()

  $deadline = (Get-Date).AddSeconds(25)
  while ((Get-Date) -lt $deadline) {
    $obj = Receive-Message
    if ($null -eq $obj) { continue }
    if ($obj.id -eq $id) { return $obj }
    if ($obj.method) { [void]$script:events.Add($obj) }
  }
  return $null
}

function Read-Events {
  param([int]$Seconds = 6)
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $deadline) {
    $obj = Receive-Message -TimeoutMs 700
    if ($null -ne $obj -and $obj.method) { [void]$script:events.Add($obj) }
  }
}

function Eval-Json {
  param([string]$Expression)
  $r = Send-Cdp 'Runtime.evaluate' @{ expression = $Expression; returnByValue = $true; awaitPromise = $false }
  if ($r -and $r.result -and $r.result.result) { return $r.result.result.value }
  return $null
}

[void](Send-Cdp 'Network.enable')
[void](Send-Cdp 'Page.enable')
[void](Send-Cdp 'Runtime.enable')
[void](Send-Cdp 'DOM.enable')

if ($Eval) {
  [void](Send-Cdp 'Runtime.enable')
  $out = Eval-Json $Eval
  Write-Output "EVAL_RESULT_START"
  Write-Output $out
  Write-Output "EVAL_RESULT_END"
  return
}

$probe = Eval-Json "JSON.stringify({fileInputs: document.querySelectorAll('input[type=file]').length, forms: document.querySelectorAll('form[action*=""add_comment""], form[name=""comment_form""], #comment-form').length, editors: document.querySelectorAll('[contenteditable=true]').length, title: document.title})"
Write-Output ("PROBE " + $probe)

if ($DumpOnly) {
  $dump = Eval-Json "(function(){var f=document.querySelector('form[name=""comment_form""], #comment-form, form[action*=""add_comment""]');var o={hasForm:!!f,fields:[],hidden:[],imgsInEditor:0};if(f){try{new FormData(f).forEach(function(v,k){o.fields.push(k+'='+(typeof v==='string'?v.slice(0,80):'[file]'))})}catch(e){o.err=String(e)}f.querySelectorAll('input[type=hidden],textarea').forEach(function(el){o.hidden.push((el.name||el.id||'?')+'='+String(el.value||'').slice(0,80))})}return JSON.stringify(o)})()"
  Write-Output ("DUMP " + $dump)
  return
}

if (-not $ImagePath) { throw "需要 -ImagePath" }
if (-not (Test-Path $ImagePath)) { throw "图片不存在: $ImagePath" }
$winPath = (Resolve-Path $ImagePath).Path

# 1) 页面里已有 file 输入就直接用
$nodeId = $null
$doc = Send-Cdp 'DOM.getDocument' @{ depth = 1 }
$rootId = $doc.result.root.nodeId
$selector = 'form[action*="add_comment"] input[type=file], #comments input[type=file], input[type=file]'
$q = Send-Cdp 'DOM.querySelector' @{ nodeId = $rootId; selector = $selector }
if ($q -and $q.result -and $q.result.nodeId -gt 0) { $nodeId = $q.result.nodeId }
if ($null -eq $nodeId) {
  # 页面状态变了（编辑框收起等）：刷一下再来
  Write-Output "NO_INPUT_RELOAD"
  [void](Send-Cdp 'Page.reload' @{ ignoreCache = $true })
  Start-Sleep -Seconds 6
  $doc = Send-Cdp 'DOM.getDocument' @{ depth = 1 }
  $rootId = $doc.result.root.nodeId
  $q = Send-Cdp 'DOM.querySelector' @{ nodeId = $rootId; selector = $selector }
  if ($q -and $q.result -and $q.result.nodeId -gt 0) { $nodeId = $q.result.nodeId }
}
Write-Output ("EXISTING_FILE_INPUT " + $nodeId)

# 2) 没有就让页面自己把上传器打开（找「图片/上传」按钮点一下）
$clickInfo = ""
if ($null -eq $nodeId) {
  [void](Send-Cdp 'Page.setInterceptFileChooserDialog' @{ enabled = $true })
  $clickInfo = Eval-Json @'
(function(){
  var roots = ['form[action*="add_comment"]','.comment-form','#comments'];
  var re = /(图片|照片|上传|photo|upload|image)/i;
  for (var s=0;s<roots.length;s++){
    var root = document.querySelector(roots[s]); if(!root) continue;
    var els = root.querySelectorAll('a,button,label');
    for (var i=0;i<els.length;i++){
      var el = els[i];
      var txt = (el.textContent||'').replace(/\s+/g,'');
      var t = txt + ' ' + (el.getAttribute('title')||'') + ' ' + (el.className||'');
      if (t.length > 60) continue;
      if (!re.test(t)) continue;
      try { el.click(); } catch(e) { continue }
      return 'clicked <'+el.tagName.toLowerCase()+' class="'+String(el.className).slice(0,40)+'"> '+txt.slice(0,16);
    }
  }
  return 'no-trigger';
})()
'@
  Write-Output ("CLICK " + $clickInfo)

  $backendNodeId = $null
  for ($i = 0; $i -lt 12 -and $null -eq $backendNodeId; $i++) {
    Read-Events -Seconds 1
    foreach ($ev in $script:events) {
      if ($ev.method -eq 'Page.fileChooserOpened' -and $ev.params.backendNodeId) { $backendNodeId = [int]$ev.params.backendNodeId; break }
    }
  }
  Write-Output ("CHOOSER_BACKEND_NODE " + $backendNodeId)
  if ($backendNodeId) {
    [void](Send-Cdp 'DOM.setFileInputFiles' @{ files = @($winPath); backendNodeId = $backendNodeId })
  } else {
    $q2 = Send-Cdp 'DOM.querySelector' @{ nodeId = $rootId; selector = 'input[type=file]' }
    if ($q2 -and $q2.result -and $q2.result.nodeId -gt 0) {
      [void](Send-Cdp 'DOM.setFileInputFiles' @{ files = @($winPath); nodeId = $q2.result.nodeId })
      Write-Output "SET_VIA_QUERY"
    } else {
      Write-Output "NO_UPLOADER_FOUND"
    }
  }
} else {
  [void](Send-Cdp 'DOM.setFileInputFiles' @{ files = @($winPath); nodeId = $nodeId })
  Write-Output "SET_VIA_EXISTING"
}

# 3) 等上传（网络事件）
Read-Events -Seconds 14

# 4) dump 表单字段（图片最终怎么带上去）
$dump = Eval-Json @'
(function(){
  var f = document.querySelector('form[name="comment_form"], #comment-form, form[action*="add_comment"]');
  var o = { hasForm: !!f, fields: [], hidden: [], imgsInEditor: 0, editorHtml: '' };
  if (f) {
    try { new FormData(f).forEach(function(v,k){ o.fields.push(k+'='+(typeof v==='string'?v.slice(0,80):'[file]')) }) } catch(e){ o.err=String(e) }
    f.querySelectorAll('input[type=hidden],textarea').forEach(function(el){ o.hidden.push((el.name||el.id||'?')+'='+String(el.value||'').slice(0,80)) });
    var ed = f.querySelector('[contenteditable=true]') || f.parentElement;
    if (ed) { o.imgsInEditor = ed.querySelectorAll('img').length; o.editorHtml = String(ed.innerHTML||'').slice(0,300); }
  }
  return JSON.stringify(o);
})()
'@

$writes = @()
foreach ($ev in $script:events) {
  if ($ev.method -eq 'Network.requestWillBeSent') {
    $req = $ev.params.request
    $url = [string]$req.url
    if ($url -like '*douban.com*' -and $req.method -ne 'GET') {
      $pd = [string]$req.postData
      if ($pd.Length -gt 240) { $pd = $pd.Substring(0, 240) }
      $writes += [pscustomobject]@{ method = $req.method; url = $url; postData = $pd }
    }
  }
}

$result = [pscustomobject]@{
  target = [pscustomobject]@{ title = $target.title; url = $target.url }
  probe = $probe
  clickInfo = $clickInfo
  imagePath = $winPath
  writes = $writes
  formDump = $dump
}
$result | ConvertTo-Json -Depth 8 | Out-File -FilePath $OutFile -Encoding utf8
Write-Output ("WROTE " + $OutFile + " writes=" + $writes.Count)
