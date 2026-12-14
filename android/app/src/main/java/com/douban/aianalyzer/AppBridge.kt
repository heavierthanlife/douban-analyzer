package com.douban.aianalyzer

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Base64
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import androidx.core.app.NotificationCompat
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.TimeUnit

/**
 * 原生宿主：统一管理存储、WebView 消息中继、OkHttp 流式 HTTP、下载保存与保活。
 */
class BridgeHost(
    private val context: Context,
    private val onOpenOptions: (hash: String) -> Unit,
    private val onDarkModeChanged: (dark: Boolean) -> Unit,
    private val onNativeUiChanged: (on: Boolean) -> Unit,
    private val onDomReady: (layer: String) -> Unit,
    private val onContentReady: (layer: String) -> Unit,
    private val onOpenInApp: (url: String) -> Unit,
    private val onOpenExternal: (url: String) -> Unit,
    private val onThemeChanged: (String) -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val prefs: SharedPreferences =
        context.getSharedPreferences("da_app_storage", Context.MODE_PRIVATE)

    init {
        migrateLegacyNulPrefixes()
    }

    /** 将 v189 写入的 "\u0000raw:"（含 XML 1.0 非法 NUL 字节）一次性平滑迁回可见 ASCII 前缀 */
    private fun migrateLegacyNulPrefixes() {
        try {
            val all = prefs.all
            var editor: SharedPreferences.Editor? = null
            for ((k, raw) in all) {
                val s = raw as? String ?: continue
                if (s.startsWith(LEGACY_NUL_RAW_PREFIX)) {
                    val ed = editor ?: prefs.edit().also { editor = it }
                    ed.putString(k, RAW_JSON_PREFIX + s.substring(LEGACY_NUL_RAW_PREFIX.length))
                }
            }
            editor?.apply()
        } catch (_: Exception) {
        }
    }

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(600, TimeUnit.SECONDS)
        .writeTimeout(120, TimeUnit.SECONDS)
        .build()

    private val activeCalls = ConcurrentHashMap<String, Call>()

    /** 最近观察到的写请求（方法 + URL），用来学「豆瓣把图传到哪」这类未知接口 */
    private val portSource = ConcurrentHashMap<String, String>()
    private val pendingToEngine = ConcurrentLinkedQueue<String>()

    @Volatile var engineReady: Boolean = false
    @Volatile var mainWebView: WebView? = null
    @Volatile var detailWebView: WebView? = null
    @Volatile var optionsWebView: WebView? = null
    @Volatile var engineWebView: WebView? = null
    @Volatile var mineWebView: WebView? = null
    @Volatile var isResponsiveMode: Boolean = true
    @Volatile var isNativeUiMode: Boolean = true
    @Volatile var isDarkMode: Boolean = false
    @Volatile var mainOverlayOpen: Boolean = false
    @Volatile var detailOverlayOpen: Boolean = false
    @Volatile var mineOverlayOpen: Boolean = false

    /**
     * 该层的下拉手势是否由 JS 接管。
     * 接管时宿主必须关掉 SwipeRefreshLayout 的下拉刷新，否则父布局会抢走触摸，
     * 页首继续往上滑就变成「刷新整页」而不是「加载上一页」。
     */
    @Volatile var mainPullGesture: Boolean = false
    @Volatile var detailPullGesture: Boolean = false
    @Volatile var minePullGesture: Boolean = false
    @Volatile var currentUserAgent: String =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

    fun setOverlayOpen(role: String, open: Boolean) {
        when (role) {
            "detail" -> detailOverlayOpen = open
            "mine" -> mineOverlayOpen = open
            else -> mainOverlayOpen = open
        }
    }

@JavascriptInterface
    fun setChromeTheme(theme: String) {
        val name = theme.trim().lowercase()
        if (name.isBlank()) return
        mainHandler.post { onThemeChanged(name) }
    }

    fun openExternal(url: String) {
        if (url.isBlank()) return
        mainHandler.post { onOpenExternal(url) }
    }

    fun openInApp(url: String) {
        if (url.isBlank()) return
        mainHandler.post { onOpenInApp(url) }
    }

    fun notifyDomReady(role: String) {
        mainHandler.post { onDomReady(role) }
    }

    fun notifyContentReady(role: String) {
        mainHandler.post { onContentReady(role) }
    }

    fun setPullGesture(role: String, on: Boolean) {
        when (role) {
            "detail" -> detailPullGesture = on
            "mine" -> minePullGesture = on
            else -> mainPullGesture = on
        }
    }

    private fun webViewFor(role: String): WebView? = when (role) {
        "engine" -> engineWebView
        "options" -> optionsWebView
        "mine" -> mineWebView
        "detail" -> detailWebView
        else -> mainWebView
    }

    private fun evalJs(target: WebView?, call: String) {
        if (target == null) return
        mainHandler.post {
            target.evaluateJavascript(call, null)
        }
    }

    fun storageGet(keysJson: String): String {
        val all = prefs.all
        val trimmed = keysJson.trim()
        val sb = StringBuilder(256)
        sb.append('{')
        var first = true

        fun appendEntry(k: String, raw: Any?) {
            val rawJson = extractRawJsonValue(raw) ?: return
            if (!first) sb.append(',')
            first = false
            sb.append(JSONObject.quote(k)).append(':').append(rawJson)
        }

        if (trimmed == "null" || trimmed.isEmpty()) {
            for ((k, raw) in all) {
                appendEntry(k, raw)
            }
            sb.append('}')
            return sb.toString()
        }
        val keys = mutableListOf<String>()
        if (trimmed.startsWith("[")) {
            val arr = JSONArray(trimmed)
            for (i in 0 until arr.length()) keys.add(arr.optString(i))
        } else if (trimmed.startsWith("\"")) {
            keys.add(JSONArray("[$trimmed]").getString(0))
        } else {
            keys.add(trimmed)
        }
        for (k in keys) {
            if (all.containsKey(k)) {
                appendEntry(k, all[k])
            }
        }
        sb.append('}')
        return sb.toString()
    }

    fun storageSet(itemsJson: String) {
        val obj = JSONObject(itemsJson)
        val editor = prefs.edit()
        val it = obj.keys()
        while (it.hasNext()) {
            val k = it.next()
            // 直接存原始 JSON 值片段，避免每次读取再走 JSONObject 全树解析与二次序列化
            editor.putString(k, RAW_JSON_PREFIX + toRawJson(obj.get(k)))
        }
        editor.apply()
    }

    fun storageRemove(keysJson: String) {
        val arr = JSONArray(keysJson)
        val editor = prefs.edit()
        for (i in 0 until arr.length()) editor.remove(arr.optString(i))
        editor.apply()
    }

    private fun toRawJson(value: Any?): String = when (value) {
        null, JSONObject.NULL -> "null"
        is String -> JSONObject.quote(value)
        is JSONObject, is JSONArray, is Boolean, is Number -> value.toString()
        else -> JSONObject.quote(value.toString())
    }

    /** 兼容新版 "da_raw:<json>"（XML 1.0 安全可见前缀）、v189 "\u0000raw:<json>" 与旧版 "{\"v\":...}" */
    private fun extractRawJsonValue(raw: Any?): String? {
        val s = raw as? String ?: return null
        if (s.startsWith(RAW_JSON_PREFIX)) {
            return s.substring(RAW_JSON_PREFIX.length)
        }
        if (s.startsWith(LEGACY_NUL_RAW_PREFIX)) {
            return s.substring(LEGACY_NUL_RAW_PREFIX.length)
        }
        return try {
            val obj = JSONObject(s)
            if (obj.has("v")) toRawJson(obj.get("v")) else null
        } catch (_: Exception) {
            null
        }
    }

    /** 仅允许白名单内的本地构建产物在极端 CSP 页面回退注入 */
    fun evalAsset(role: String, assetName: String) {
        val clean = assetName.trim()
        if (clean !in ALLOWED_EVAL_ASSETS) return
        val target = webViewFor(role) ?: return
        val code = try {
            context.assets.open("web/$clean").bufferedReader().use { it.readText() }
        } catch (_: Exception) {
            return
        }
        val prefix = if (clean == "content-app.js") "window.__DA_ROLE__='$role';" else ""
        evalJs(target, prefix + code)
    }

    private fun dispatchToEngine(jsCall: String) {
        if (engineReady && engineWebView != null) {
            evalJs(engineWebView, jsCall)
        } else {
            pendingToEngine.add(jsCall)
        }
    }

    fun markEngineReady() {
        engineReady = true
        while (true) {
            val call = pendingToEngine.poll() ?: break
            evalJs(engineWebView, call)
        }
    }

    fun sendToEngine(envelopeJson: String) {
        val q = JSONObject.quote(envelopeJson)
        dispatchToEngine("window.__daAppCallbacks?.onMessage?.($q);")
    }

    fun sendToClient(tabId: String, envelopeJson: String) {
        val q = JSONObject.quote(envelopeJson)
        evalJs(webViewFor(tabId), "window.__daAppCallbacks?.onMessage?.($q);")
    }

    fun portOpen(portId: String, name: String, source: String) {
        portSource[portId] = source
        val qId = JSONObject.quote(portId)
        val qName = JSONObject.quote(name)
        dispatchToEngine("window.__daAppCallbacks?.onPortOpen?.($qId, $qName);")
    }

    fun portPost(portId: String, from: String, msgJson: String) {
        val qId = JSONObject.quote(portId)
        val qMsg = JSONObject.quote(msgJson)
        if (from == "engine") {
            val targetRole = portSource[portId] ?: "main"
            evalJs(webViewFor(targetRole), "window.__daAppCallbacks?.onPortMessage?.($qId, $qMsg);")
        } else {
            dispatchToEngine("window.__daAppCallbacks?.onPortMessage?.($qId, $qMsg);")
        }
    }

    fun portClose(portId: String, from: String) {
        val source = portSource.remove(portId) ?: "main"
        val qId = JSONObject.quote(portId)
        if (from == "engine") {
            evalJs(webViewFor(source), "window.__daAppCallbacks?.onPortDisconnect?.($qId);")
        } else {
            dispatchToEngine("window.__daAppCallbacks?.onPortDisconnect?.($qId);")
        }
    }

    fun httpStart(
        callerRole: String,
        reqId: String,
        url: String,
        method: String,
        headersJson: String,
        body: String,
        includeDoubanCookies: Boolean
    ) {
        val target = webViewFor(callerRole)
        val qId = JSONObject.quote(reqId)

        val builder = Request.Builder().url(url)
        var contentType = "application/json; charset=utf-8"
        var requestWantsStream = false

        try {
            val hdrs = JSONObject(headersJson)
            val keys = hdrs.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                val v = hdrs.optString(k)
                if (k.equals("x-da-stream", ignoreCase = true)) {
                    requestWantsStream = v == "1" || v.equals("true", ignoreCase = true)
                    continue
                }
                if (k.equals("accept", ignoreCase = true) && v.contains("text/event-stream", ignoreCase = true)) {
                    requestWantsStream = true
                }
                if (k.equals("content-type", ignoreCase = true) && v.isNotBlank()) {
                    contentType = v
                } else if (!k.equals("content-length", ignoreCase = true)) {
                    builder.header(k, v)
                }
            }
        } catch (_: Exception) {
        }

        if (includeDoubanCookies) {
            val cookie = CookieManager.getInstance().getCookie(url)
            if (!cookie.isNullOrBlank()) {
                builder.header("Cookie", cookie)
            }
            val ua = currentUserAgent
            if (ua.isNotBlank()) {
                builder.header("User-Agent", ua)
            }
            if (url.contains("douban.com")) {
                // rexxar 接口（m.douban.com）优先用对应站点 Referer，其他用 www.douban.com/group/
                val referer = if (url.contains("m.douban.com")) "https://m.douban.com/" else "https://www.douban.com/group/"
                builder.header("Referer", referer)
            }
        }

        val upperMethod = method.uppercase()
        if (upperMethod == "GET" || upperMethod == "HEAD") {
            builder.method(upperMethod, null)
        } else {
            builder.method(upperMethod, body.toRequestBody(contentType.toMediaTypeOrNull()))
        }

        val call = httpClient.newCall(builder.build())
        activeCalls[reqId] = call

        call.enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                activeCalls.remove(reqId)
                val qErr = JSONObject.quote(e.message ?: "网络请求失败")
                evalJs(target, "window.__daAppCallbacks?.onHttpDone?.($qId, $qErr);")
            }

            override fun onResponse(call: Call, response: Response) {
                try {
                    val resHeaders = JSONObject()
                    for (name in response.headers.names()) {
                        resHeaders.put(name.lowercase(), response.header(name) ?: "")
                    }
                    val qHdr = JSONObject.quote(resHeaders.toString())
                    val finalUrl = response.request.url.toString()
                    val redirected = response.priorResponse != null
                    val qFinalUrl = JSONObject.quote(finalUrl)
                    val respType = response.header("Content-Type").orEmpty()
                    val isEventStream =
                        respType.contains("text/event-stream", ignoreCase = true) ||
                            (requestWantsStream && response.isSuccessful)

                    if (!isEventStream) {
                        // 普通 HTML / JSON 请求：在 OkHttp 工作线程一次性读完并单次投递主线程，避免每 4KB 一次 evaluateJavascript
                        val bytes = response.body?.bytes() ?: ByteArray(0)
                        activeCalls.remove(reqId)
                        if (call.isCanceled()) return
                        val b64 = if (bytes.isNotEmpty()) Base64.encodeToString(bytes, Base64.NO_WRAP) else ""
                        val qBody = JSONObject.quote(b64)
                        evalJs(
                            target,
                            "if(window.__daAppCallbacks?.onHttpComplete){window.__daAppCallbacks.onHttpComplete($qId,${response.code},$qHdr,$qBody,$qFinalUrl,$redirected);}" +
                                "else{window.__daAppCallbacks?.onHttpHead?.($qId,${response.code},$qHdr,$qFinalUrl,$redirected);" +
                                (if (b64.isNotEmpty()) "window.__daAppCallbacks?.onHttpChunk?.($qId,$qBody);" else "") +
                                "window.__daAppCallbacks?.onHttpDone?.($qId,\"\");}"
                        )
                        return
                    }

                    // SSE 流式请求：按 ~32ms 时间窗或 24KB 阈值合并连续 token 分片，降低主线程跨进程唤醒频率
                    evalJs(target, "window.__daAppCallbacks?.onHttpHead?.($qId, ${response.code}, $qHdr, $qFinalUrl, $redirected);")
                    val ins = response.body?.byteStream()
                    if (ins != null) {
                        val buf = ByteArray(8192)
                        val batch = ByteArrayOutputStream(16384)
                        while (!call.isCanceled()) {
                            val read = ins.read(buf)
                            if (read < 0) break
                            if (read == 0) continue
                            batch.reset()
                            batch.write(buf, 0, read)
                            val batchStart = SystemClock.elapsedRealtime()
                            while (!call.isCanceled() && batch.size() < 24576) {
                                val avail = try {
                                    ins.available()
                                } catch (_: Exception) {
                                    0
                                }
                                if (avail > 0) {
                                    val more = ins.read(buf, 0, minOf(buf.size, avail))
                                    if (more > 0) {
                                        batch.write(buf, 0, more)
                                        continue
                                    }
                                    break
                                }
                                if (SystemClock.elapsedRealtime() - batchStart >= 32L) break
                                try {
                                    Thread.sleep(10L)
                                } catch (_: InterruptedException) {
                                    break
                                }
                            }
                            val merged = batch.toByteArray()
                            if (merged.isNotEmpty()) {
                                val b64 = Base64.encodeToString(merged, Base64.NO_WRAP)
                                val qChunk = JSONObject.quote(b64)
                                evalJs(target, "window.__daAppCallbacks?.onHttpChunk?.($qId, $qChunk);")
                            }
                        }
                    }
                    activeCalls.remove(reqId)
                    evalJs(target, "window.__daAppCallbacks?.onHttpDone?.($qId, \"\");")
                } catch (e: Exception) {
                    activeCalls.remove(reqId)
                    val qErr = JSONObject.quote(e.message ?: "读取响应失败")
                    evalJs(target, "window.__daAppCallbacks?.onHttpDone?.($qId, $qErr);")
                } finally {
                    response.close()
                }
            }
        })
    }

    fun httpAbort(reqId: String) {
        activeCalls.remove(reqId)?.cancel()
    }

    fun saveDownload(filename: String, mime: String, base64Data: String) {
        val bytes = try {
            Base64.decode(base64Data, Base64.DEFAULT)
        } catch (e: Exception) {
            showToast("导出失败：数据解码出错")
            return
        }
        val cleanName = filename.replace(Regex("""[\\/:*?"<>|]"""), "_").ifBlank { "douban-ai-export.dat" }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, cleanName)
                    put(MediaStore.Downloads.MIME_TYPE, mime.ifBlank { "application/octet-stream" })
                    put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/DoubanAI")
                }
                val resolver = context.contentResolver
                val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IOException("无法创建下载文件")
                resolver.openOutputStream(uri)?.use { it.write(bytes) }
                showToast("已保存到 Download/DoubanAI/$cleanName")
            } else {
                @Suppress("DEPRECATION")
                val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "DoubanAI")
                if (!dir.exists()) dir.mkdirs()
                val file = File(dir, cleanName)
                file.writeBytes(bytes)
                showToast("已保存到 ${file.absolutePath}")
            }
        } catch (e: Exception) {
            showToast("保存失败：${e.message}")
        }
    }

    fun notify(title: String, message: String) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channelId = "da_events"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(channelId) == null) {
            nm.createNotificationChannel(
                NotificationChannel(channelId, "分析完成提醒", NotificationManager.IMPORTANCE_DEFAULT)
            )
        }
        val n = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_nav_group)
            .setContentTitle(title)
            .setContentText(message)
            .setAutoCancel(true)
            .build()
        nm.notify((System.currentTimeMillis() % 100000).toInt(), n)
    }

    fun setKeepAlive(active: Boolean, text: String) {
        mainHandler.post {
            try {
                KeepAliveService.update(context, active, text)
            } catch (_: Exception) {
            }
        }
    }

    /**
     * 复制文本到剪贴板。
     * 页面侧优先用这个（WebView 里 navigator.clipboard 有时没权限），
     * 拿到就返回，拿不到页面会自己退回 execCommand。
     */
    @JavascriptInterface
    fun copyText(text: String) {
        if (text.isBlank()) return
        mainHandler.post {
            try {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("douban", text))
                showToast("已复制")
            } catch (e: Exception) {
                showToast("复制失败：${e.message}")
            }
        }
    }

    /** 系统分享面板（微信 / QQ / 其他），文本里已经带好标题与链接 */
    @JavascriptInterface
    fun shareText(title: String, text: String) {
        if (text.isBlank()) return
        mainHandler.post {
            try {
                val send = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text)
                    if (title.isNotBlank()) putExtra(Intent.EXTRA_SUBJECT, title)
                }
                val chooser = Intent.createChooser(send, "分享到").apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(chooser)
            } catch (e: Exception) {
                showToast("分享失败：${e.message}")
            }
        }
    }

    fun openOptions(hash: String) {
        mainHandler.post { onOpenOptions(hash) }
    }

    fun applyDarkModeFromJs(dark: Boolean) {
        isDarkMode = dark
        mainHandler.post { onDarkModeChanged(dark) }
    }

    fun applyNativeUiModeFromJs(on: Boolean) {
        isNativeUiMode = on
        mainHandler.post { onNativeUiChanged(on) }
    }

    fun showToast(msg: String) {
        mainHandler.post { Toast.makeText(context, msg, Toast.LENGTH_LONG).show() }
    }

    companion object {
        // 可见 ASCII 前缀（XML 1.0 安全）：旧版包装格式恒为 "{\"v\":...}" 以 '{' 开头，绝不冲突
        private const val RAW_JSON_PREFIX = "da_raw:"
        private const val LEGACY_NUL_RAW_PREFIX = "\u0000raw:"
        private val ALLOWED_EVAL_ASSETS = setOf("content-app.js", "content-panel.js")
    }
}

/**
 * 挂到每个 WebView 上的轻量 JS 接口，把调用转交给 BridgeHost。
 */
class JsBridgeEndpoint(
    private val host: BridgeHost,
    private val role: String
) {
    @JavascriptInterface
    fun storageGet(keysJson: String): String = host.storageGet(keysJson)

    @JavascriptInterface
    fun storageSet(itemsJson: String) = host.storageSet(itemsJson)

    @JavascriptInterface
    fun storageRemove(keysJson: String) = host.storageRemove(keysJson)

    @JavascriptInterface
    fun sendToEngine(envelopeJson: String) = host.sendToEngine(envelopeJson)

    @JavascriptInterface
    fun sendToClient(tabId: String, envelopeJson: String) = host.sendToClient(tabId, envelopeJson)

    @JavascriptInterface
    fun portOpen(portId: String, name: String, source: String) = host.portOpen(portId, name, source)

    @JavascriptInterface
    fun portPost(portId: String, from: String, msgJson: String) = host.portPost(portId, from, msgJson)

    @JavascriptInterface
    fun portClose(portId: String, from: String) = host.portClose(portId, from)

    @JavascriptInterface
    fun httpStart(
        reqId: String,
        url: String,
        method: String,
        headersJson: String,
        body: String,
        includeDoubanCookies: Boolean
    ) = host.httpStart(role, reqId, url, method, headersJson, body, includeDoubanCookies)

    @JavascriptInterface
    fun httpAbort(reqId: String) = host.httpAbort(reqId)

    @JavascriptInterface
    fun openOptions(hash: String) = host.openOptions(hash)

    @JavascriptInterface
    fun saveDownload(filename: String, mime: String, base64Data: String) =
        host.saveDownload(filename, mime, base64Data)

    @JavascriptInterface
    fun notify(title: String, message: String) = host.notify(title, message)

    @JavascriptInterface
    fun setKeepAlive(active: Boolean, text: String) = host.setKeepAlive(active, text)

    @JavascriptInterface
    fun getAppVersion(): String = "0.1-beta"

    @JavascriptInterface
    fun getResponsiveMode(): Boolean = host.isResponsiveMode

    @JavascriptInterface
    fun getNativeUiMode(): Boolean = host.isNativeUiMode

    @JavascriptInterface
    fun setNativeUiMode(on: Boolean) = host.applyNativeUiModeFromJs(on)

    @JavascriptInterface
    fun getDarkMode(): Boolean = host.isDarkMode

    @JavascriptInterface
    fun setDarkMode(dark: Boolean) = host.applyDarkModeFromJs(dark)

    /**
     * 网页换了六套主题之一 → 原生标题栏 / 底栏 / 状态栏跟着换。
     *
     * 注意：这个方法**必须**在 JsBridgeEndpoint 上再转发一次。
     * 网页里的 window.__DA_ANDROID__ 是这个端点，不是 BridgeHost；
     * v155 只在 BridgeHost 上加了这个方法，于是网页拿到的是 undefined，
     * 主题通知从来没到过宿主，壳永远停在启动时读到的那个主题。
     */
    @JavascriptInterface
    fun setChromeTheme(theme: String) = host.setChromeTheme(theme)

    @JavascriptInterface
    fun setOverlayOpen(open: Boolean) = host.setOverlayOpen(role, open)

    @JavascriptInterface
    fun setPullGesture(on: Boolean) = host.setPullGesture(role, on)

    /** HTML 解析完毕（DOMContentLoaded）：通知宿主立刻注入准原生脚本，不等图片/外链阻塞 onPageFinished */
    @JavascriptInterface
    fun domReady() = host.notifyDomReady(role)

    /** 准原生界面已经挂好了：宿主可以把这层淡入显示（无闪屏） */
    @JavascriptInterface
    fun contentReady() = host.notifyContentReady(role)

    /** 设置页里点「打开豆列」：交给 App 内的详情层展示 */
    @JavascriptInterface
    fun openInApp(url: String) = host.openInApp(url)

    /** 第三方链接确认后用系统默认浏览器打开 */
    @JavascriptInterface
    fun openExternal(url: String) = host.openExternal(url)

    /** 最近观察到的写请求（JSON 数组）：调试点「记录最近请求」时取用 */
    @JavascriptInterface
    fun markEngineReady() = host.markEngineReady()

    /** 极端 CSP 页面脚本加载失败时的本地白名单回退执行 */
    @JavascriptInterface
    fun evalAsset(assetName: String) = host.evalAsset(role, assetName)
}
