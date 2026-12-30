package com.douban.aianalyzer

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Intent
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Base64
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.WebView
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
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
import java.util.concurrent.Executors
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
    private val onThemeChanged: (String) -> Unit,
    private val onRequestStoragePermission: ((onResult: (Boolean) -> Unit) -> Unit)? = null
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val ioExecutor = Executors.newCachedThreadPool()
    private val prefs: SharedPreferences =
        context.getSharedPreferences("da_app_storage", Context.MODE_PRIVATE)

    init {
        migrateLegacyNulPrefixes()
    }

    /** 将 v189 写入的 "\u0000raw:"（含 XML 1.0 非法 NUL 字节）一次性平滑迁回可见 ASCII 前缀 */
    private fun migrateLegacyNulPrefixes() {
        // 只在升级后第一次启动扫描一次全量 key；之后用布尔标记跳过，避免每次冷启动 O(n) 遍历
        val migrationKey = "da_migration_nul_prefix_v1"
        if (prefs.getBoolean(migrationKey, false)) return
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
            (editor ?: prefs.edit()).putBoolean(migrationKey, true).apply()
        } catch (_: Exception) {
        }
    }

    /** Activity 销毁时调用：取消所有请求、关闭线程池、丢弃主线程回调，避免泄漏 Activity/WebView */
    fun release() {
        if (released) return
        released = true
        try {
            activeCalls.values.forEach { it.cancel() }
        } catch (_: Exception) {
        }
        activeCalls.clear()
        try {
            httpClient.dispatcher.cancelAll()
        } catch (_: Exception) {
        }
        pendingToEngine.clear()
        portSource.clear()
        userAgentByRole.clear()
        try {
            ioExecutor.shutdownNow()
        } catch (_: Exception) {
        }
        mainHandler.removeCallbacksAndMessages(null)
        mainWebView = null
        detailWebView = null
        mineWebView = null
        optionsWebView = null
        engineWebView = null
    }

    fun setUserAgentFor(role: String, ua: String) {
        currentUserAgent = ua
        userAgentByRole[role] = ua
    }

    private fun currentUserAgentFor(role: String): String = userAgentByRole[role] ?: currentUserAgent

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(600, TimeUnit.SECONDS)
        .writeTimeout(120, TimeUnit.SECONDS)
        .build()

    private val activeCalls = ConcurrentHashMap<String, Call>()

    /** 最近观察到的写请求（方法 + URL），用来学「豆瓣把图传到哪」这类未知接口 */
    private val portSource = ConcurrentHashMap<String, String>()
    private val pendingToEngine = ConcurrentLinkedQueue<String>()

    /** Activity 销毁后置位：阻止 evalJs / 新请求再触碰已销毁的 WebView */
    @Volatile private var released: Boolean = false

    /** 按 WebView 角色记录各自 UA（登录/注册页与主站页 UA 不同时，原生 HTTP 用对应层 UA） */
    private val userAgentByRole = ConcurrentHashMap<String, String>()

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
        if (target == null || released) return
        mainHandler.post {
            if (released) return@post
            try {
                target.evaluateJavascript(call, null)
            } catch (_: Exception) {
            }
        }
    }

    /**
     * 统一向 IO 线程池提交任务。
     *
     * release() 会 shutdownNow()，如果先检查 released 再直接 execute，中间仍有竞态会抛
     * RejectedExecutionException（桥线程/工作线程未兜底）。这里把提交本身包住。
     */
    private fun submitIo(task: () -> Unit): Boolean {
        if (released) return false
        return try {
            ioExecutor.execute { task() }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun storageGet(keysJson: String): String {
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
            // 只有确实要全量 dump 时才遍历整个 prefs
            for ((k, raw) in prefs.all) {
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
        // 指定 key 时直接按 key 读取，不再先把整个 SharedPreferences 拷贝成 Map（冷启动读主题更快）
        for (k in keys) {
            val raw = try {
                prefs.getString(k, null)
            } catch (_: Exception) {
                null
            }
            if (raw != null) appendEntry(k, raw)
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
        if (!BuildConfig.ENABLE_AI && clean != "content-app.js") return
        val target = webViewFor(role) ?: return
        val code = try {
            context.assets.open("web/$clean").bufferedReader().use { it.readText() }
        } catch (_: Exception) {
            return
        }
        val prefix = if (clean == "content-app.js") {
            "window.__DA_ROLE__='$role';window.__DA_READER_ONLY__=${!BuildConfig.ENABLE_AI};"
        } else {
            ""
        }
        evalJs(target, prefix + code)
    }

    private fun dispatchToEngine(jsCall: String) {
        if (!BuildConfig.ENABLE_AI || released) return
        if (engineReady && engineWebView != null) {
            evalJs(engineWebView, jsCall)
        } else {
            // engine 长期未就绪时不让队列无限增长
            if (pendingToEngine.size >= 200) pendingToEngine.poll()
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
        if (released) return
        val target = webViewFor(callerRole)
        val qId = JSONObject.quote(reqId)

        val builder = Request.Builder().url(url)
        var contentType = "application/json; charset=utf-8"
        var requestWantsStream = false
        var hasUserAgent = false
        var hasReferer = false
        var hasCookie = false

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
                    if (k.equals("user-agent", ignoreCase = true)) hasUserAgent = true
                    if (k.equals("referer", ignoreCase = true)) hasReferer = true
                    if (k.equals("cookie", ignoreCase = true)) hasCookie = true
                    builder.header(k, v)
                }
            }
        } catch (_: Exception) {
        }

        val isDoubanMain = DoubanRouter.isDoubanHost(url)
        val isDoubanCdn = DoubanRouter.isDoubanCdnHost(url)
        if (includeDoubanCookies || isDoubanMain || isDoubanCdn) {
            if (includeDoubanCookies && isDoubanMain && !hasCookie) {
                val cookie = CookieManager.getInstance().getCookie(url)
                if (!cookie.isNullOrBlank()) {
                    builder.header("Cookie", cookie)
                }
            }
            val ua = currentUserAgentFor(callerRole)
            if (!hasUserAgent && ua.isNotBlank()) {
                builder.header("User-Agent", ua)
            }
            if (!hasReferer && (isDoubanMain || isDoubanCdn)) {
                // rexxar 接口（m.douban.com）优先用对应站点 Referer；主站与 *.doubanio.com 图床统一带豆瓣小组 Referer 防盗链（避免 418/403）
                val referer = if (url.contains("m.douban.com", ignoreCase = true)) {
                    "https://m.douban.com/"
                } else {
                    "https://www.douban.com/group/"
                }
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

    private fun buildDoubanImageCandidates(rawUrl: String): List<String> {
        val trimmed = rawUrl.trim()
        if (trimmed.isEmpty()) return emptyList()
        val out = mutableListOf(trimmed)
        if (DoubanRouter.isDoubanCdnHost(trimmed)) {
            try {
                val uri = Uri.parse(trimmed)
                val cleanBuilder = uri.buildUpon().clearQuery()
                for (name in uri.queryParameterNames) {
                    if (name != "sa_cv" && name != "sa_ct") {
                        for (v in uri.getQueryParameters(name)) {
                            cleanBuilder.appendQueryParameter(name, v)
                        }
                    }
                }
                for (fallbackHost in listOf("img9.doubanio.com", "img1.doubanio.com")) {
                    val alt = cleanBuilder.authority(fallbackHost).build().toString()
                    if (alt !in out) out.add(alt)
                }
            } catch (_: Exception) {
            }
        }
        return out
    }

    private fun resolveImageExtension(mime: String, url: String): String {
        val sub = mime.substringAfter('/', "").substringBefore(';').trim().lowercase()
        when (sub) {
            "jpeg", "jpg" -> return "jpg"
            "png", "webp", "gif", "bmp", "avif" -> return sub
        }
        val cleanPath = url.substringBefore('?').substringBefore('#')
        val ext = cleanPath.substringAfterLast('.', "").lowercase()
        return when (ext) {
            "jpeg", "jpg" -> "jpg"
            "png", "webp", "gif", "bmp", "avif" -> ext
            else -> "jpg"
        }
    }

    /**
     * 将字节写入手机公共存储：
     *  - 图片类型（MIME 以 image/ 开头）写入系统相册 Pictures/DoubanAI（MediaStore.Images），保存后手机相册与微信发图立即可见；
     *  - 其它导出文件（JSON 备份 / 诊断包等）写入 Download/DoubanAI（MediaStore.Downloads）。
     *  - Android 10+（API 29+）走分区存储零权限直写；Android 7~9 自动检查/申请 WRITE_EXTERNAL_STORAGE。
     */
    private fun persistToPublicStorage(
        bytes: ByteArray,
        filename: String,
        mime: String,
        onComplete: ((ok: Boolean, error: String) -> Unit)? = null
    ) {
        val cleanName = filename.replace(Regex("""[\\/:*?"<>|]"""), "_").ifBlank { "douban-ai-export.dat" }
        val cleanMime = mime.substringBefore(';').trim().ifBlank { "application/octet-stream" }
        val isImage = cleanMime.startsWith("image/", ignoreCase = true)

        fun doWrite() {
            submitIo {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val resolver = context.contentResolver
                        val collection = if (isImage) {
                            MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                        } else {
                            MediaStore.Downloads.EXTERNAL_CONTENT_URI
                        }
                        val relDir = if (isImage) {
                            "${Environment.DIRECTORY_PICTURES}/DoubanAI"
                        } else {
                            "${Environment.DIRECTORY_DOWNLOADS}/DoubanAI"
                        }
                        val values = ContentValues().apply {
                            put(MediaStore.MediaColumns.DISPLAY_NAME, cleanName)
                            put(MediaStore.MediaColumns.MIME_TYPE, cleanMime)
                            put(MediaStore.MediaColumns.RELATIVE_PATH, relDir)
                            put(MediaStore.MediaColumns.IS_PENDING, 1)
                        }
                        val uri = resolver.insert(collection, values)
                            ?: throw IOException("无法创建系统媒体文件")
                        try {
                            val os = resolver.openOutputStream(uri)
                                ?: throw IOException("无法打开输出流")
                            os.use { it.write(bytes) }
                            val doneValues = ContentValues().apply {
                                put(MediaStore.MediaColumns.IS_PENDING, 0)
                            }
                            resolver.update(uri, doneValues, null, null)
                        } catch (e: Exception) {
                            try {
                                resolver.delete(uri, null, null)
                            } catch (_: Exception) {
                            }
                            throw e
                        }
                        val label = if (isImage) "已保存到相册 Pictures/DoubanAI/$cleanName" else "已保存到 Download/DoubanAI/$cleanName"
                        showToast(label)
                        onComplete?.invoke(true, "")
                    } else {
                        @Suppress("DEPRECATION")
                        val baseDir = Environment.getExternalStoragePublicDirectory(
                            if (isImage) Environment.DIRECTORY_PICTURES else Environment.DIRECTORY_DOWNLOADS
                        )
                        val dir = File(baseDir, "DoubanAI")
                        if (!dir.exists() && !dir.mkdirs()) {
                            throw IOException("无法创建目录 ${dir.absolutePath}")
                        }
                        val file = File(dir, cleanName)
                        file.writeBytes(bytes)
                        if (isImage) {
                            MediaScannerConnection.scanFile(
                                context,
                                arrayOf(file.absolutePath),
                                arrayOf(cleanMime),
                                null
                            )
                        }
                        val label = if (isImage) "已保存到相册 ${file.absolutePath}" else "已保存到 ${file.absolutePath}"
                        showToast(label)
                        onComplete?.invoke(true, "")
                    }
                } catch (e: Exception) {
                    val errMsg = e.message ?: "写入存储失败"
                    showToast("保存失败：$errMsg")
                    onComplete?.invoke(false, errMsg)
                }
            }
        }

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.WRITE_EXTERNAL_STORAGE
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                val requester = onRequestStoragePermission
                if (requester != null) {
                    mainHandler.post {
                        requester { ok ->
                            if (ok) {
                                doWrite()
                            } else {
                                showToast("保存失败：未授予存储权限")
                                onComplete?.invoke(false, "未授予存储权限")
                            }
                        }
                    }
                    return
                }
            }
        }
        doWrite()
    }

    fun saveDownload(filename: String, mime: String, base64Data: String) {
        if (released) return
        submitIo {
            val bytes = try {
                Base64.decode(base64Data, Base64.DEFAULT)
            } catch (_: Exception) {
                showToast("导出失败：数据解码出错")
                return@submitIo
            }
            persistToPublicStorage(bytes, filename, mime)
        }
    }

    /** 原生直连下载原图并存入系统相册（自带豆瓣 Referer/UA 与过期的 nenya 签名域名自动降级重试） */
    fun downloadImage(callerRole: String, reqId: String, url: String) {
        if (released) return
        val target = webViewFor(callerRole)
        val qId = JSONObject.quote(reqId)
        val candidates = buildDoubanImageCandidates(url)
        if (candidates.isEmpty()) {
            evalJs(target, "window.__daAppCallbacks?.onDownloadDone?.($qId, false, \"无效图片地址\");")
            return
        }

        submitIo {
            var fetchedBytes: ByteArray? = null
            var fetchedMime = ""
            var usedUrl = candidates.first()
            var lastError = "下载失败"

            for (candidate in candidates) {
                try {
                    val reqBuilder = Request.Builder().url(candidate).get()
                    val ua = currentUserAgentFor(callerRole)
                    if (ua.isNotBlank()) reqBuilder.header("User-Agent", ua)
                    if (DoubanRouter.isDoubanHost(candidate) || DoubanRouter.isDoubanCdnHost(candidate)) {
                        reqBuilder.header("Referer", "https://www.douban.com/group/")
                    }
                    if (DoubanRouter.isDoubanHost(candidate)) {
                        val cookie = CookieManager.getInstance().getCookie(candidate)
                        if (!cookie.isNullOrBlank()) reqBuilder.header("Cookie", cookie)
                    }
                    httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                        if (resp.isSuccessful) {
                            val body = resp.body?.bytes()
                            if (body != null && body.isNotEmpty()) {
                                fetchedBytes = body
                                fetchedMime = resp.header("Content-Type").orEmpty()
                                usedUrl = candidate
                            } else {
                                lastError = "图片内容为空"
                            }
                        } else {
                            lastError = "HTTP ${resp.code}"
                        }
                    }
                    if (fetchedBytes != null) break
                } catch (e: Exception) {
                    lastError = e.message ?: "网络请求异常"
                }
            }

            val bytes = fetchedBytes
            if (bytes == null) {
                showToast("保存原图失败：$lastError")
                val qErr = JSONObject.quote(lastError)
                evalJs(target, "window.__daAppCallbacks?.onDownloadDone?.($qId, false, $qErr);")
                return@submitIo
            }

            val ext = resolveImageExtension(fetchedMime, usedUrl)
            val finalMime = if (fetchedMime.startsWith("image/", ignoreCase = true)) {
                fetchedMime.substringBefore(';').trim()
            } else {
                when (ext) {
                    "png" -> "image/png"
                    "webp" -> "image/webp"
                    "gif" -> "image/gif"
                    else -> "image/jpeg"
                }
            }
            val filename = "douban-img-${System.currentTimeMillis()}.$ext"
            persistToPublicStorage(bytes, filename, finalMime) { ok, err ->
                val qErr = JSONObject.quote(err)
                evalJs(target, "window.__daAppCallbacks?.onDownloadDone?.($qId, $ok, $qErr);")
            }
        }
    }

    /** 兜底接管 WebView 原生下载事件（原网页模式下点击下载链接 / data: 导出） */
    fun downloadFromWebView(
        url: String,
        userAgent: String?,
        contentDisposition: String?,
        mimeType: String?
    ) {
        val trimmed = url.trim()
        if (trimmed.isEmpty()) return
        if (trimmed.startsWith("data:", ignoreCase = true)) {
            val comma = trimmed.indexOf(',')
            if (comma > 5) {
                val meta = trimmed.substring(5, comma)
                val dataPart = trimmed.substring(comma + 1)
                val mime = meta.substringBefore(';').ifBlank { mimeType.orEmpty().ifBlank { "application/octet-stream" } }
                val ext = if (mime.startsWith("image/", true)) resolveImageExtension(mime, "") else "dat"
                val name = "douban-download-${System.currentTimeMillis()}.$ext"
                if (meta.contains(";base64", ignoreCase = true)) {
                    saveDownload(name, mime, dataPart)
                } else {
                    val rawBytes = Uri.decode(dataPart).toByteArray(Charsets.UTF_8)
                    persistToPublicStorage(rawBytes, name, mime)
                }
            }
            return
        }
        if (!trimmed.startsWith("http://", ignoreCase = true) && !trimmed.startsWith("https://", ignoreCase = true)) {
            return
        }
        showToast("正在下载…")
        submitIo {
            val candidates = buildDoubanImageCandidates(trimmed)
            var fetchedBytes: ByteArray? = null
            var respMime = mimeType.orEmpty()
            var usedUrl = trimmed
            var lastError = "下载失败"

            for (candidate in candidates) {
                try {
                    val reqBuilder = Request.Builder().url(candidate).get()
                    val ua = userAgent?.takeIf { it.isNotBlank() } ?: currentUserAgent
                    if (ua.isNotBlank()) reqBuilder.header("User-Agent", ua)
                    if (DoubanRouter.isDoubanHost(candidate) || DoubanRouter.isDoubanCdnHost(candidate)) {
                        reqBuilder.header("Referer", "https://www.douban.com/group/")
                    }
                    if (DoubanRouter.isDoubanHost(candidate)) {
                        val cookie = CookieManager.getInstance().getCookie(candidate)
                        if (!cookie.isNullOrBlank()) reqBuilder.header("Cookie", cookie)
                    }
                    httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                        if (resp.isSuccessful) {
                            val body = resp.body?.bytes()
                            if (body != null && body.isNotEmpty()) {
                                fetchedBytes = body
                                val ct = resp.header("Content-Type").orEmpty()
                                if (ct.isNotBlank()) respMime = ct
                                usedUrl = candidate
                            }
                        } else {
                            lastError = "HTTP ${resp.code}"
                        }
                    }
                    if (fetchedBytes != null) break
                } catch (e: Exception) {
                    lastError = e.message ?: "网络请求异常"
                }
            }

            val bytes = fetchedBytes
            if (bytes == null) {
                showToast("下载失败：$lastError")
                return@submitIo
            }
            val cleanMime = respMime.substringBefore(';').trim().let {
                if (it.isBlank() || it == "image/*") {
                    when (resolveImageExtension("", usedUrl)) {
                        "png" -> "image/png"
                        "webp" -> "image/webp"
                        "gif" -> "image/gif"
                        else -> if (DoubanRouter.isDoubanCdnImage(usedUrl)) "image/jpeg" else "application/octet-stream"
                    }
                } else {
                    it
                }
            }
            val guessedName = if (cleanMime.startsWith("image/", ignoreCase = true)) {
                "douban-img-${System.currentTimeMillis()}.${resolveImageExtension(cleanMime, usedUrl)}"
            } else {
                URLUtil.guessFileName(usedUrl, contentDisposition, cleanMime)
            }
            persistToPublicStorage(bytes, guessedName, cleanMime)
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
        if (!BuildConfig.ENABLE_AI || released) return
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
     *
     * 注意：真正暴露给网页的是 JsBridgeEndpoint 的消息分发；
     * BridgeHost 上的方法本身不会注册到 WebView。
     */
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
 * 网页消息桥的宿主端分发器。
 *
 * 不再用 addJavascriptInterface（它会对所有 frame 暴露、原生侧也无法分辨调用来自哪个 frame），
 * 而是由 MainActivity 通过 WebViewCompat.addWebMessageListener 注册，只接受
 * 允许 origin 的主 frame 发来的 JSON 消息：
 *   {"id": 1, "m": "storageGet", "a": ["[\"k\"]"]}
 * 带 id 的消息需要回复（经 JavaScriptReplyProxy 发回 {"id":..,"ok":true,"v":..}），
 * 不带 id 的是单向通知，不回复。
 */
class JsBridgeEndpoint(
    private val host: BridgeHost,
    private val role: String
) {
    fun handleMessage(raw: String): String? {
        val msg = try {
            JSONObject(raw)
        } catch (_: Exception) {
            return null
        }
        val method = msg.optString("m", "")
        if (method.isEmpty()) return null
        val hasId = msg.has("id") && !msg.isNull("id")
        val args = msg.optJSONArray("a") ?: JSONArray()
        return try {
            val result = dispatch(method, args)
            if (!hasId) null else JSONObject().apply {
                put("id", msg.get("id"))
                put("ok", true)
                if (result != null) put("v", result)
            }.toString()
        } catch (e: Exception) {
            if (!hasId) null else JSONObject().apply {
                put("id", msg.get("id"))
                put("ok", false)
                put("error", e.message ?: "bridge error")
            }.toString()
        }
    }

    private fun dispatch(method: String, a: JSONArray): Any? = when (method) {
        "storageGet" -> storageGet(a.optString(0))
        "storageSet" -> {
            storageSet(a.optString(0))
            null
        }
        "storageRemove" -> {
            storageRemove(a.optString(0))
            null
        }
        "sendToEngine" -> {
            sendToEngine(a.optString(0))
            null
        }
        "sendToClient" -> {
            sendToClient(a.optString(0), a.optString(1))
            null
        }
        "portOpen" -> {
            portOpen(a.optString(0), a.optString(1), a.optString(2))
            null
        }
        "portPost" -> {
            portPost(a.optString(0), a.optString(1), a.optString(2))
            null
        }
        "portClose" -> {
            portClose(a.optString(0), a.optString(1))
            null
        }
        "httpStart" -> {
            httpStart(
                a.optString(0),
                a.optString(1),
                a.optString(2),
                a.optString(3),
                a.optString(4),
                a.optBoolean(5, false)
            )
            null
        }
        "httpAbort" -> {
            httpAbort(a.optString(0))
            null
        }
        "openOptions" -> {
            openOptions(a.optString(0))
            null
        }
        "saveDownload" -> {
            saveDownload(a.optString(0), a.optString(1), a.optString(2))
            null
        }
        "notify" -> {
            notify(a.optString(0), a.optString(1))
            null
        }
        "setKeepAlive" -> {
            setKeepAlive(a.optBoolean(0, false), a.optString(1))
            null
        }
        "getAppVersion" -> getAppVersion()
        "getResponsiveMode" -> getResponsiveMode()
        "getNativeUiMode" -> getNativeUiMode()
        "setNativeUiMode" -> {
            setNativeUiMode(a.optBoolean(0, false))
            null
        }
        "getDarkMode" -> getDarkMode()
        "setDarkMode" -> {
            setDarkMode(a.optBoolean(0, false))
            null
        }
        "setChromeTheme" -> {
            setChromeTheme(a.optString(0))
            null
        }
        "setOverlayOpen" -> {
            setOverlayOpen(a.optBoolean(0, false))
            null
        }
        "setPullGesture" -> {
            setPullGesture(a.optBoolean(0, false))
            null
        }
        "domReady" -> {
            domReady()
            null
        }
        "contentReady" -> {
            contentReady()
            null
        }
        "openInApp" -> {
            openInApp(a.optString(0))
            null
        }
        "openExternal" -> {
            openExternal(a.optString(0))
            null
        }
        "markEngineReady" -> {
            markEngineReady()
            null
        }
        "evalAsset" -> {
            evalAsset(a.optString(0))
            null
        }
        "downloadImage" -> {
            downloadImage(a.optString(0), a.optString(1))
            null
        }
        "copyText" -> {
            copyText(a.optString(0))
            null
        }
        "shareText" -> {
            shareText(a.optString(0), a.optString(1))
            null
        }
        else -> throw IllegalArgumentException("unknown bridge method: $method")
    }

    fun storageGet(keysJson: String): String = host.storageGet(keysJson)

    fun storageSet(itemsJson: String) = host.storageSet(itemsJson)

    fun storageRemove(keysJson: String) = host.storageRemove(keysJson)

    fun sendToEngine(envelopeJson: String) = host.sendToEngine(envelopeJson)

    fun sendToClient(tabId: String, envelopeJson: String) = host.sendToClient(tabId, envelopeJson)

    fun portOpen(portId: String, name: String, source: String) = host.portOpen(portId, name, source)

    fun portPost(portId: String, from: String, msgJson: String) = host.portPost(portId, from, msgJson)

    fun portClose(portId: String, from: String) = host.portClose(portId, from)

    fun httpStart(
        reqId: String,
        url: String,
        method: String,
        headersJson: String,
        body: String,
        includeDoubanCookies: Boolean
    ) = host.httpStart(role, reqId, url, method, headersJson, body, includeDoubanCookies)

    fun httpAbort(reqId: String) = host.httpAbort(reqId)

    fun openOptions(hash: String) = host.openOptions(hash)

    fun saveDownload(filename: String, mime: String, base64Data: String) =
        host.saveDownload(filename, mime, base64Data)

    fun notify(title: String, message: String) = host.notify(title, message)

    fun setKeepAlive(active: Boolean, text: String) = host.setKeepAlive(active, text)

    fun getAppVersion(): String = BuildConfig.VERSION_NAME

    fun getResponsiveMode(): Boolean = host.isResponsiveMode

    fun getNativeUiMode(): Boolean = host.isNativeUiMode

    fun setNativeUiMode(on: Boolean) = host.applyNativeUiModeFromJs(on)

    fun getDarkMode(): Boolean = host.isDarkMode

    fun setDarkMode(dark: Boolean) = host.applyDarkModeFromJs(dark)

    /**
     * 网页换了六套主题之一 → 原生标题栏 / 底栏 / 状态栏跟着换。
     *
     * 注意：这个方法**必须**在 JsBridgeEndpoint 上再转发一次（通过 dispatch 的 "setChromeTheme" 分支）。
     * 网页里的 window.__DA_ANDROID__ 是 JS 门面，最终走消息到这里，不是 BridgeHost；
     * v155 只在 BridgeHost 上加了这个方法，于是网页拿到的是 undefined，
     * 主题通知从来没到过宿主，壳永远停在启动时读到的那个主题。
     */
    fun setChromeTheme(theme: String) = host.setChromeTheme(theme)

    fun setOverlayOpen(open: Boolean) = host.setOverlayOpen(role, open)

    fun setPullGesture(on: Boolean) = host.setPullGesture(role, on)

    /** HTML 解析完毕（DOMContentLoaded）：通知宿主立刻注入准原生脚本，不等图片/外链阻塞 onPageFinished */
    fun domReady() = host.notifyDomReady(role)

    /** 准原生界面已经挂好了：宿主可以把这层淡入显示（无闪屏） */
    fun contentReady() = host.notifyContentReady(role)

    /** 设置页里点「打开豆列」：交给 App 内的详情层展示 */
    fun openInApp(url: String) = host.openInApp(url)

    /** 第三方链接确认后用系统默认浏览器打开 */
    fun openExternal(url: String) = host.openExternal(url)

    /** 最近观察到的写请求（JSON 数组）：调试点「记录最近请求」时取用 */
    fun markEngineReady() = host.markEngineReady()

    /** 极端 CSP 页面脚本加载失败时的本地白名单回退执行 */
    fun evalAsset(assetName: String) = host.evalAsset(role, assetName)

    /** 原生工作线程直连下载原图并写入系统相册 */
    fun downloadImage(reqId: String, url: String) = host.downloadImage(role, reqId, url)

    /** 复制文本到系统剪贴板（页面侧 navigator.clipboard 在 WebView 内常不可用） */
    fun copyText(text: String) = host.copyText(text)

    /** 拉起系统分享面板（微信 / QQ / 其他） */
    fun shareText(title: String, text: String) = host.shareText(title, text)
}
