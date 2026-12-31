package com.douban.aianalyzer

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.google.android.material.bottomnavigation.BottomNavigationView
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class MainActivity : AppCompatActivity() {

    private lateinit var rootLayout: LinearLayout
    private lateinit var topBar: LinearLayout
    private lateinit var divTop: View
    private lateinit var divBottom: View

    private lateinit var mainWebView: WebView
    private lateinit var detailWebView: WebView
    private var optionsWebView: WebView? = null
    private var engineWebView: WebView? = null
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var swipeDetail: SwipeRefreshLayout
    private lateinit var swipeMine: SwipeRefreshLayout
    private lateinit var mineWebView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var bottomNav: BottomNavigationView

    private lateinit var btnBack: ImageButton
    private lateinit var tvTitle: TextView
    private lateinit var btnBackGroup: TextView
    private lateinit var btnSearch: TextView
    private lateinit var btnUaMode: TextView
    private lateinit var btnRefresh: ImageButton

    private lateinit var bridgeHost: BridgeHost
    private lateinit var assetLoader: WebViewAssetLoader
    private var hasContentAppAsset: Boolean = false
    private var assetVersionTag: String = "1"
    private var optionsLoaded: Boolean = false
    private var activityResumed: Boolean = true
    private val pausedWebViews = mutableSetOf<WebView>()
    /** 系统 WebView 是否支持消息桥（Chrome 88+）；不支持时不注入页面脚本，避免脚本对着空壳桥崩溃 */
    private var bridgeSupported: Boolean = false

    /** 默认开启准原生界面（1B），点顶栏可热切换回原网页兜底 */
    private var isNativeUiMode = true
    private var isDarkMode = false
    /** 当前原生壳配色对应的主题名（light/dark/mint/sepia/ocean/night），切层时据此重套 */
    private var currentTheme: String = "light"
    private var appliedShellTheme: String = ""
    private var lastWebTabId: Int = R.id.nav_group

    /** 帖子详情层的入口页与它下面原来那一层：返回时精确回到原来那一页，而不是一律回小组 */
    private var detailEntryUrl = ""
    private var detailEntryCleared = false
    /**
     * 详情层里的导航是不是「用户自己点的」。
     *
     * 不是用户点的（比如 /accounts/ 302 到 accounts.douban.com）就属于入口页的一部分：
     * 要把入口地址跟着重定向更新，否则返回键会以为「还有一个上一页」，
     * 先退到一个空页、再退一次才关层 —— 这就是「账号页返回混乱」的来源。
     */
    private var detailUserNavigated = false
    private var detailOriginLayer = "main"


    /** 根页连按两次返回才退出 */
    private var lastBackPressedAt = 0L

    /**
     * 新页面「先藏后显」的令牌。
     *
     * WebView 会把电脑版页面先画出来，等 onPageFinished 注入准原生脚本后才变样，
     * 于是刷新/退回/点进都会闪一下电脑版。现在每次加载都先把 WebView 透明化，
     * 等准原生界面 mount 完（contentReady）再淡入，中间只看到干净的底色。
     */
    private val uiHandler = Handler(Looper.getMainLooper())
    private val loadTokens = mutableMapOf<String, Int>()
    /** 记录已经注入过脚本的 loadToken，避免 DOMContentLoaded + onPageFinished 重复注入 */
    private val injectedTokens = mutableMapOf<String, Int>()
    private val loadTriggerSource = mutableMapOf<String, String>()
    /** 每层「开始加载」的时刻，用来算「从导航到界面就绪」花了多久 */
    private val loadStartedAt = mutableMapOf<String, Long>()
    /** 记录每层上一跳是否在登录页：离开登录页的瞬间立即 flush Cookie，避免登录完强杀丢态 */
    private val wasLoginByLayer = mutableMapOf<String, Boolean>()

    /** 启动骨架：加载期间显示占位条，而不是一块纯色 */
    private var skeleton: LinearLayout? = null
    private val skeletonBlocks = mutableListOf<View>()

    /**
     * 第三方网页强制移动版：覆盖页面自带的桌面 viewport，并把超宽内容压回屏幕宽度。
     * 以前只在「没有 viewport」时才补，于是带 width=1280 的站点照样横向溢出、显示得像残缺的桌面版。
     */
    private val MOBILE_FIT_JS = """
(function(){
  var head = document.head || document.documentElement;
  var m = document.querySelector('meta[name=viewport]');
  if (!m) { m = document.createElement('meta'); m.setAttribute('name','viewport'); head.appendChild(m); }
  m.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=3, user-scalable=yes');
  if (!document.getElementById('da-ext-fit')) {
    var s = document.createElement('style');
    s.id = 'da-ext-fit';
    s.textContent = 'html,body{max-width:100%!important;overflow-x:hidden!important}' +
      'img,video,table,iframe,pre{max-width:100%!important;height:auto!important}';
    head.appendChild(s);
  }
})();
""".trimIndent()

    /**
     * document-start 的启动遮罩。
     *
     * WebView 会先把电脑版布局画出来，我们的准原生脚本要等 onPageFinished 才注入，
     * 中间这段时间就是「闪一下原网页」。这里在页面自己的脚本之前就把 body 蒙住
     * （只留 App 的底色），等准原生壳挂上去（或切回原网页）时由页面侧摘掉。
     * 万一我们的脚本没跑起来，8 秒后自动摘，不能一直蒙着。
     */
    private val BOOT_MASK_JS = """
(function(){
  if (window.top !== window) return;
  try {
    var s = document.createElement('style');
    s.id = 'da-boot-mask';
    s.textContent = 'body{visibility:hidden!important}';
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
  setTimeout(function(){ var m = document.getElementById('da-boot-mask'); if (m) m.remove(); }, 5000);
  function notifyReady(){
    try {
      var n = window.__DA_NATIVE__;
      if (n && n.postMessage) n.postMessage(JSON.stringify({m:'domReady',a:[]}));
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifyReady, { once: true });
  } else {
    notifyReady();
  }
})();
""".trimIndent()

    /** 给这层 WebView 装上 document-start 遮罩（不支持就算了，不能因此崩） */
    private fun installBootMask(wv: WebView) {
        try {
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return
            WebViewCompat.addDocumentStartJavaScript(
                wv,
                BOOT_MASK_JS,
                setOf("https://*.douban.com", "https://douban.com"),
            )
        } catch (e: Throwable) {
            Log.w("DoubanAi", "启动遮罩安装失败：${e.message}")
        }
    }

    /** 只信任豆瓣主站/子域与 App 自带页面（appassets）的 https 来源 */
    private fun isAllowedBridgeOrigin(origin: Uri?): Boolean {
        if (origin == null) return false
        if (!origin.scheme.equals("https", ignoreCase = true)) return false
        val host = origin.host?.lowercase() ?: return false
        return host == "douban.com" || host.endsWith(".douban.com") || host == APPASSETS_HOST
    }

    /**
     * 给 WebView 安装消息桥（取代 addJavascriptInterface）。
     *
     * addWebMessageListener 的 allowedOriginRules 只把这些 origin 的页面放进白名单，
     * 回调里再校验 isMainFrame 与 sourceOrigin：第三方 iframe 即便注入到了对象也调不动宿主。
     */
    private fun installNativeBridge(wv: WebView, role: String) {
        if (!bridgeSupported) return
        val endpoint = JsBridgeEndpoint(bridgeHost, role)
        try {
            WebViewCompat.addWebMessageListener(
                wv,
                BRIDGE_OBJECT_NAME,
                BRIDGE_ALLOWED_ORIGINS,
                object : WebViewCompat.WebMessageListener {
                    override fun onPostMessage(
                        view: WebView,
                        message: WebMessageCompat,
                        sourceOrigin: Uri,
                        isMainFrame: Boolean,
                        replyProxy: JavaScriptReplyProxy
                    ) {
                        if (!isMainFrame) return
                        if (!isAllowedBridgeOrigin(sourceOrigin)) return
                        if (message.type != WebMessageCompat.TYPE_STRING) return
                        val data = message.data ?: return
                        val reply = endpoint.handleMessage(data) ?: return
                        try {
                            replyProxy.postMessage(reply)
                        } catch (_: Exception) {
                        }
                    }
                }
            )
        } catch (e: Throwable) {
            Log.w("DoubanAi", "消息桥注册失败（$role）：${e.message}")
        }
    }

    /** 把宿主当前主题/准原生模式同步到页面缓存的 __DA_HOST_STATE__（供同步 getter 读取） */
    private fun pushHostState(vararg views: WebView?) {
        val js = "window.__DA_HOST_STATE__=Object.assign(window.__DA_HOST_STATE__||{},{" +
            "darkMode:${bridgeHost.isDarkMode}," +
            "nativeUiMode:${bridgeHost.isNativeUiMode}," +
            "responsiveMode:${bridgeHost.isResponsiveMode}" +
            "});"
        for (v in views) {
            if (v == null) continue
            try {
                v.evaluateJavascript(js, null)
            } catch (_: Exception) {
            }
        }
    }

    private var mobileUserAgent = ""
    /** 桌面 Chrome UA：www.douban.com 在 Mobile UA 下会隐藏回帖、豆邮 404、账号设置页引导下载 App */
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    /** 按层记录上一次为 UA 切换而重载的 URL，避免多层并发导航时互相覆盖 */
    private val lastUaSwitchedUrl = mutableMapOf<String, String>()
    /** Cookie 落盘可能做磁盘 I/O：统一切到单线程后台执行，并合并重复请求 */
    private val cookieFlushExecutor = Executors.newSingleThreadExecutor()
    private val cookieFlushPending = AtomicBoolean(false)

    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { res ->
            val cb = fileChooserCallback
            fileChooserCallback = null
            if (cb == null) return@registerForActivityResult
            val result = WebChromeClient.FileChooserParams.parseResult(res.resultCode, res.data)
            cb.onReceiveValue(result)
        }

    private val notifPermLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ -> }

    private var pendingStoragePermCallback: ((Boolean) -> Unit)? = null
    private val storagePermLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val cb = pendingStoragePermCallback
            pendingStoragePermCallback = null
            cb?.invoke(granted)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val uiPrefs = getSharedPreferences("da_ui_prefs", MODE_PRIVATE)
        isNativeUiMode = uiPrefs.getBoolean("native_ui_mode", true)

        val assetBytes = try {
            assets.open("web/content-app.js").use { it.available() }
        } catch (_: Exception) {
            0
        }
        hasContentAppAsset = assetBytes > 0
        val verCode = try {
            val info = packageManager.getPackageInfo(packageName, 0)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode else @Suppress("DEPRECATION") info.versionCode.toLong()
        } catch (_: Exception) {
            0L
        }
        assetVersionTag = "${verCode}_$assetBytes"
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        bindViews()
        setupBridge(uiPrefs)
        setupWebViews()
        setupNavigation(uiPrefs)
        setupBackHandler()
        if (BuildConfig.ENABLE_AI) {
            maybeAskNotificationPermission()
        }

        // 从共享存储同步初始主题（六套；旧版只有 darkMode 也能回落）
        applyStoredChromeTheme()

        if (BuildConfig.ENABLE_AI && bridgeSupported) {
            engineWebView?.loadUrl(DoubanRouter.ENGINE_URL)
        }

        val sharedUrl = extractIntentUrl(intent)
        if (sharedUrl != null && DoubanRouter.isTopicUrl(sharedUrl)) {
            loadDoubanUrl(mainWebView, DoubanRouter.GROUP_HOME)
            openDetailPage(sharedUrl)
        } else {
            loadDoubanUrl(mainWebView, sharedUrl ?: DoubanRouter.GROUP_HOME)
        }
        syncWebViewLifecycle()
    }

    private fun readStoredDarkMode(): Boolean {
        return try {
            val raw = bridgeHost.storageGet("[\"darkMode\"]")
            org.json.JSONObject(raw).optBoolean("darkMode", false)
        } catch (_: Exception) {
            false
        }
    }

    private fun desiredUaFor(url: String): String =
        if (!DoubanRouter.isDoubanHost(url) || DoubanRouter.needsMobileUa(url)) mobileUserAgent else desktopUserAgent

    private fun roleOf(view: WebView): String = when {
        view === detailWebView -> "detail"
        view === mineWebView -> "mine"
        optionsWebView != null && view === optionsWebView -> "options"
        engineWebView != null && view === engineWebView -> "engine"
        else -> "main"
    }

    private fun setUa(view: WebView, ua: String) {
        if (view.settings.userAgentString != ua) {
            view.settings.userAgentString = ua
        }
        // 每层各自记录 UA：主/详情/我的并发加载时，原生 OkHttp 不会拿到另一层覆盖后的 UA
        bridgeHost.setUserAgentFor(roleOf(view), ua)
    }

    /** 异步把 WebView 的 Cookie 刷到磁盘，避免在 onPause / 导航回调的主线程里阻塞 */
    private fun scheduleCookieFlush() {
        if (!cookieFlushPending.compareAndSet(false, true)) return
        try {
            cookieFlushExecutor.execute {
                try {
                    CookieManager.getInstance().flush()
                } catch (_: Exception) {
                } finally {
                    cookieFlushPending.set(false)
                }
            }
        } catch (_: Exception) {
            cookieFlushPending.set(false)
        }
    }

    private fun loadDoubanUrl(view: WebView, url: String) {
        val full = DoubanRouter.toFullDoubanUrl(url)
        setUa(view, desiredUaFor(full))
        // 从「我的」或站内桥直接 loadUrl 进入小组/帖子页时，WebView 默认不带 Referer；
        // 补上豆瓣小组站内 Referer（与 AppBridge OkHttp 保持一致），登录/认证页不加。
        if (DoubanRouter.isDoubanHost(full) && !DoubanRouter.isLoginPage(full) && full.contains("/group/")) {
            val referer = if (view === detailWebView && detailOriginLayer == "mine") {
                DoubanRouter.NOTICE_HOME
            } else {
                "https://www.douban.com/group/"
            }
            view.loadUrl(full, mapOf("Referer" to referer))
        } else {
            view.loadUrl(full)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val sharedUrl = extractIntentUrl(intent) ?: return
        bottomNav.selectedItemId = R.id.nav_group
        showGroupTab()
        if (DoubanRouter.isTopicUrl(sharedUrl)) {
            openDetailPage(sharedUrl)
        } else {
            closeDetailPage()
            loadDoubanUrl(mainWebView, sharedUrl)
        }
    }

    override fun onPause() {
        super.onPause()
        activityResumed = false
        syncWebViewLifecycle()
        scheduleCookieFlush()
    }

    override fun onResume() {
        super.onResume()
        activityResumed = true
        syncWebViewLifecycle()
        // 从后台回来 / 系统重绘后，窗口底色可能被主题带回默认浅色：强制重套一次当前配色
        applyShellTheme(currentTheme, force = true)
    }

    override fun onDestroy() {
        uiHandler.removeCallbacksAndMessages(null)
        // Activity 销毁时引擎/请求也随之结束：先停保活与网络，再销毁 WebView，避免泄漏与后台空跑
        if (BuildConfig.ENABLE_AI) {
            try {
                KeepAliveService.update(applicationContext, false, "")
            } catch (_: Exception) {
            }
        }
        bridgeHost.release()
        mainWebView.destroy()
        detailWebView.destroy()
        mineWebView.destroy()
        optionsWebView?.destroy()
        engineWebView?.destroy()
        cookieFlushExecutor.shutdown()
        super.onDestroy()
    }

    private fun isOptionsVisible(): Boolean = optionsWebView?.visibility == View.VISIBLE

    /** 设置页按需加载：首次切入「AI 设置」Tab（已可见且 onResume 后）再加载，避免在 paused 态预加载超时并省冷启动资源 */
    private fun ensureOptionsLoaded(initialHash: String = "") {
        val opt = optionsWebView ?: return
        if (!BuildConfig.ENABLE_AI || optionsLoaded || !bridgeSupported) return
        optionsLoaded = true
        val targetUrl = if (initialHash.isNotBlank()) "${DoubanRouter.OPTIONS_URL}#$initialHash" else DoubanRouter.OPTIONS_URL
        opt.loadUrl(targetUrl)
    }

    private fun setWebViewActive(wv: WebView, active: Boolean) {
        if (active) {
            if (pausedWebViews.remove(wv)) {
                wv.onResume()
            }
        } else {
            if (pausedWebViews.add(wv)) {
                wv.onPause()
            }
        }
    }

    /** 仅让当前可见的展示 WebView 保持渲染帧合成，其余隐藏层暂停合成器；engineWebView 永不暂停 */
    private fun syncWebViewLifecycle() {
        val optionsVisible = activityResumed && isOptionsVisible()
        val detailVisible = activityResumed && !optionsVisible && swipeDetail.visibility == View.VISIBLE
        val mineVisible = activityResumed && !optionsVisible && !detailVisible && swipeMine.visibility == View.VISIBLE
        val mainVisible = activityResumed && !optionsVisible && !detailVisible && !mineVisible
        setWebViewActive(mainWebView, mainVisible)
        setWebViewActive(detailWebView, detailVisible)
        setWebViewActive(mineWebView, mineVisible)
        optionsWebView?.let { setWebViewActive(it, optionsVisible) }
    }

    private fun extractIntentUrl(intent: Intent?): String? {
        if (intent == null) return null
        if (intent.action == Intent.ACTION_VIEW) {
            val data = intent.dataString
            if (!data.isNullOrBlank() && DoubanRouter.isDoubanHost(data)) {
                return DoubanRouter.toFullDoubanUrl(data)
            }
        }
        if (intent.action == Intent.ACTION_SEND) {
            return DoubanRouter.extractSharedDoubanUrl(intent.getStringExtra(Intent.EXTRA_TEXT))
        }
        return null
    }

    private fun bindViews() {
        rootLayout = findViewById(R.id.root_layout)
        topBar = findViewById(R.id.top_bar)
        divTop = findViewById(R.id.div_top)
        divBottom = findViewById(R.id.div_bottom)

        mainWebView = findViewById(R.id.web_main)
        detailWebView = findViewById(R.id.web_detail)
        swipeRefresh = findViewById(R.id.swipe_refresh)
        swipeDetail = findViewById(R.id.swipe_detail)
        swipeMine = findViewById(R.id.swipe_mine)
        mineWebView = findViewById(R.id.web_mine)
        progressBar = findViewById(R.id.progress_bar)
        bottomNav = findViewById(R.id.bottom_nav)

        if (BuildConfig.ENABLE_AI) {
            val container = swipeRefresh.parent as? android.view.ViewGroup
            val opt = WebView(this).apply {
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
                visibility = View.GONE
            }
            if (container != null) {
                val progressIdx = container.indexOfChild(progressBar)
                if (progressIdx >= 0) container.addView(opt, progressIdx) else container.addView(opt)
            }
            optionsWebView = opt
            engineWebView = WebView(this)
        } else {
            bottomNav.menu.findItem(R.id.nav_ai)?.isVisible = false
        }

        btnBack = findViewById(R.id.btn_back)
        tvTitle = findViewById(R.id.tv_title)
        btnBackGroup = findViewById(R.id.btn_back_group)
        btnSearch = findViewById(R.id.btn_search)
        btnUaMode = findViewById(R.id.btn_ua_mode)
        btnRefresh = findViewById(R.id.btn_refresh)
    }

    private fun setupBridge(uiPrefs: android.content.SharedPreferences) {
        bridgeHost = BridgeHost(
            this,
            onOpenOptions = { hash ->
                if (BuildConfig.ENABLE_AI) {
                    bottomNav.selectedItemId = R.id.nav_ai
                    showOptionsTab(hash)
                }
            },
            onDarkModeChanged = { dark ->
                isDarkMode = dark
                uiPrefs.edit().putBoolean("dark_mode", dark).apply()
                // 兜底：老网页 bundle 只发 setDarkMode（没有 setChromeTheme）。
                // 明暗跟当前主题对不上时，先把壳退化到 dark / light，至少不会一直亮着。
                if (paletteOf(currentTheme).dark != dark) applyShellTheme(if (dark) "dark" else "light")
                mainWebView.evaluateJavascript("window.__daSetNativeDark?.($dark);window.__daSyncPanelDark?.($dark);", null)
                detailWebView.evaluateJavascript("window.__daSetNativeDark?.($dark);window.__daSyncPanelDark?.($dark);", null)
                pushHostState(mainWebView, detailWebView, mineWebView, optionsWebView)
            },
            onDomReady = { layer ->
                val view = layerView(layer)
                injectContentAppIfNeeded(layer, view, view.url ?: "", "dom")
            },
            onContentReady = { layer -> finishContentLoad(layer) },
            onOpenExternal = { url -> openExternal(url) },
            onThemeChanged = { theme ->
                // 网页里换了主题：原生壳（标题栏 / 底栏 / 状态栏）跟着换
                isDarkMode = paletteOf(theme).dark
                bridgeHost.isDarkMode = isDarkMode
                applyShellTheme(theme)
                pushHostState(mainWebView, detailWebView, mineWebView, optionsWebView)
                // 「我的」「豆瓣设置」这些常驻 WebView 不会重新加载，得叫它们一声才会换色
                for (wv in listOfNotNull(mainWebView, detailWebView, mineWebView, optionsWebView)) {
                    wv.evaluateJavascript(
                        "window.__daApplyTheme&&window.__daApplyTheme();" +
                            "window.__DA_APPLY_THEME__&&window.__DA_APPLY_THEME__();",
                        null
                    )
                }
            },
            onOpenInApp = { url ->
                // 走 App 内的详情层，不跳出浏览器。
                // 不要在这里切底栏：详情层会自己记住「从哪一层点进来的」（main / mine），
                // 以前强行切到小组，导致从「我的 → 豆列」点进去再返回会掉回小组列表。
                openDetailPage(url)
            },
            onNativeUiChanged = { on ->
                isNativeUiMode = on
                uiPrefs.edit().putBoolean("native_ui_mode", on).apply()
                updateLayoutModeLabel()
                pushHostState(mainWebView, detailWebView, mineWebView)
                for (wv in listOf(mainWebView, detailWebView, mineWebView)) {
                    wv.evaluateJavascript("window.__daSetNativeUi?.($on);", null)
                }
            },
            onRequestStoragePermission = { onResult ->
                pendingStoragePermCallback = onResult
                storagePermLauncher.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE)
            }
        )
        bridgeHost.isResponsiveMode = true
        bridgeHost.isNativeUiMode = isNativeUiMode
        bridgeHost.mainWebView = mainWebView
        bridgeHost.detailWebView = detailWebView
        bridgeHost.optionsWebView = optionsWebView
        bridgeHost.mineWebView = mineWebView
        bridgeHost.engineWebView = engineWebView
    }

    /** 六套主题对应的原生壳配色（和网页里 --nu-* 那套一一对应） */
    private data class ShellPalette(
        val surface: String,
        val bar: String,
        val text: String,
        val muted: String,
        val line: String,
        val accent: String,
        val dark: Boolean
    )

    /**
     * 六套主题对应的原生壳配色（和网页里 --nu-* 那套一一对应）。
     *
     * 浅色系之间也要能看出区别：bar 比 surface 略亮、但各自带自己的色调，
     * 否则「明亮 / 浅绿 / 海盐」的顶栏与底栏看起来都一样（之前全是纯白）。
     */
    private fun paletteOf(theme: String): ShellPalette = when (theme) {
        "dark" -> ShellPalette("#101317", "#1B1F24", "#E6E8EB", "#9AA4AF", "#2C3138", "#4ADE80", true)
        "night" -> ShellPalette("#0F1724", "#182231", "#E4EBF5", "#93A5BB", "#29374A", "#7CC0F5", true)
        "mint" -> ShellPalette("#EAF5EC", "#F5FBF6", "#1C2B21", "#5F7266", "#D6E8DA", "#1F7A34", false)
        "sepia" -> ShellPalette("#F4ECDD", "#FFFBF0", "#3A3125", "#7C6F5C", "#E2D5BF", "#1F6B36", false)
        "ocean" -> ShellPalette("#E9F2F9", "#F4FAFE", "#1A2A35", "#5C7284", "#D3E2EE", "#166189", false)
        else -> ShellPalette("#F2F3F5", "#FBFCFD", "#1F2328", "#6B7770", "#E3E6EA", "#008F17", false)
    }

    /** 网页存进共享存储的主题名；读不到或值不认识就按旧的 darkMode 回落 */
    private fun readStoredTheme(): String {
        val raw = try {
            bridgeHost.storageGet("[\"da_theme_v1\"]")
        } catch (_: Exception) {
            ""
        }
        val name = try {
            // 值可能是 "sepia"，也可能是被二次编码的 "\"sepia\""：去掉引号再做白名单判断
            org.json.JSONObject(raw).opt("da_theme_v1")?.toString()?.trim()?.trim('"')?.lowercase().orEmpty()
        } catch (_: Exception) {
            ""
        }
        if (name in THEME_IDS) return name
        return if (readStoredDarkMode()) "dark" else "light"
    }

    private companion object {
        /** addWebMessageListener 注入到网页的原始消息对象名；JS 门面 window.__DA_ANDROID__ 由 shim.ts 创建 */
        const val BRIDGE_OBJECT_NAME = "__DA_NATIVE__"
        const val APPASSETS_HOST = "appassets.androidplatform.net"
        /** 只允许豆瓣站点与 App 自带页面（options/engine）接入消息桥 */
        val BRIDGE_ALLOWED_ORIGINS = setOf(
            "https://*.douban.com",
            "https://douban.com",
            "https://appassets.androidplatform.net"
        )
        /** 六套主题 id，和网页 theme.ts 的 THEMES 一一对应 */
        val THEME_IDS = setOf("light", "dark", "mint", "sepia", "ocean", "night")
        val BLOCKED_TRACKER_HOSTS = setOf(
            "erebor.douban.com",
            "hm.baidu.com",
            "pos.baidu.com",
            "www.google-analytics.com",
            "ssl.google-analytics.com",
            "www.googletagmanager.com",
            "stats.g.doubleclick.net"
        )
    }

    private fun applyStoredChromeTheme() {
        val theme = readStoredTheme()
        isDarkMode = paletteOf(theme).dark
        bridgeHost.isDarkMode = isDarkMode
        applyShellTheme(theme, force = true)
    }

    private fun applyShellTheme(theme: String, force: Boolean = false) {
        currentTheme = theme
        if (!force && appliedShellTheme == theme) return
        appliedShellTheme = theme
        val p = paletteOf(theme)
        val bgSurface = Color.parseColor(p.surface)
        val bgBar = Color.parseColor(p.bar)
        val fgText = Color.parseColor(p.text)
        val fgMuted = Color.parseColor(p.muted)
        val line = Color.parseColor(p.line)
        val accent = Color.parseColor(p.accent)
        val dark = p.dark
        // 顶栏/底栏胶囊底：强调色 14% 透明度（比原来的写死浅橙更贴主题）
        val pillBg = Color.argb(0x24, Color.red(accent), Color.green(accent), Color.blue(accent))

        rootLayout.setBackgroundColor(bgSurface)
        swipeRefresh.setBackgroundColor(bgSurface)
        swipeDetail.setBackgroundColor(bgSurface)
        swipeMine.setBackgroundColor(bgSurface)
        // 下拉刷新的圆形进度底色也别再是白的
        swipeRefresh.setProgressBackgroundColorSchemeColor(bgBar)
        swipeDetail.setProgressBackgroundColorSchemeColor(bgBar)
        swipeMine.setProgressBackgroundColorSchemeColor(bgBar)
        swipeRefresh.setColorSchemeColors(accent)
        swipeDetail.setColorSchemeColors(accent)
        swipeMine.setColorSchemeColors(accent)
        // WebView 自己也有底色：不设的话深色主题下页面边缘/加载中会漏出一块白
        mainWebView.setBackgroundColor(bgSurface)
        detailWebView.setBackgroundColor(bgSurface)
        mineWebView.setBackgroundColor(bgSurface)
        optionsWebView?.setBackgroundColor(bgSurface)
        engineWebView?.setBackgroundColor(bgSurface)

        // 启动骨架：底色跟 surface，占位条跟 line
        skeleton?.setBackgroundColor(bgSurface)
        skeletonBlocks.forEach { v ->
            (v.background as? android.graphics.drawable.GradientDrawable)?.setColor(line)
        }

        // 顶栏：先清掉 Material 主题带来的 backgroundTint，否则 setBackgroundColor 会被盖掉
        topBar.backgroundTintList = null
        topBar.setBackgroundColor(bgBar)
        // 底栏是 Material BottomNavigationView，默认带 backgroundTint（= M3 的 surface），
        // 不清掉的话永远显示浅色 surface —— 这就是「换什么主题底栏都是米色」的原因
        bottomNav.backgroundTintList = null
        bottomNav.setBackgroundColor(bgBar)

        divTop.setBackgroundColor(line)
        divBottom.setBackgroundColor(line)
        tvTitle.setTextColor(fgText)
        btnBack.imageTintList = ColorStateList.valueOf(fgText)
        btnRefresh.imageTintList = ColorStateList.valueOf(fgMuted)
        progressBar.progressTintList = ColorStateList.valueOf(accent)

        btnSearch.setTextColor(accent)
        btnUaMode.setTextColor(accent)
        // 胶囊底必须染在 shape drawable 上（@drawable/pill_soft）；对 ColorDrawable tint 无效
        btnSearch.backgroundTintList = ColorStateList.valueOf(pillBg)
        btnBackGroup.setTextColor(accent)
        btnBackGroup.backgroundTintList = ColorStateList.valueOf(pillBg)

        // 底栏：选中用强调色，未选中用次要文字色
        val navStates = arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf())
        val navColors = ColorStateList(navStates, intArrayOf(accent, fgMuted))
        bottomNav.itemIconTintList = navColors
        bottomNav.itemTextColor = navColors

        // targetSdk 35 上 statusBarColor / navigationBarColor 会被系统忽略（强制 edge-to-edge），
        // 状态栏与导航栏区域露出来的是窗口/装饰视图的底色，所以这里也用 bar 色，
        // 让顶栏与底栏看起来是「一直延伸到屏幕边缘」
        window.setBackgroundDrawable(ColorDrawable(bgBar))
        window.decorView.setBackgroundColor(bgBar)
        window.statusBarColor = bgBar
        window.navigationBarColor = bgBar
        WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars = !dark
        WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightNavigationBars = !dark
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureBaseSettings(wv: WebView) {
        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(true)
            builtInZoomControls = true
            displayZoomControls = false
            allowFileAccess = false
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            // 不要开多窗口：把「新窗口」塞回同一个 WebView 会让小红书/抖音这类页面直接闪退。
            // target=_blank 交给页面侧的 JS 去掉 target（rewriteAppLinks）来保证能点开。
            setSupportMultipleWindows(false)
            setJavaScriptCanOpenWindowsAutomatically(false)
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(wv, true)
        }
        wv.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            bridgeHost.downloadFromWebView(url, userAgent, contentDisposition, mimetype)
        }
    }

    private fun buildDoubanWebClient(layer: String, swipe: SwipeRefreshLayout): WebViewClient {
        return object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (!request.isForMainFrame) return false
                val url = request.url.toString()
                // 先拆豆瓣的外链跳板：/link2/?url=… 这类中转必须按第三方处理，
                // 否则会先跳到豆瓣中转页、再被服务端 302 到站外（那时拦截已经来不及）
                val external = DoubanRouter.unwrapExternalUrl(url)
                if (external != null) {
                    promptThirdPartyLink(view, external)
                    return true
                }
                if (DoubanRouter.isBlockedAppRedirect(url)) {
                    // douban:// / doubanapp/dispatch?uri=... 能还原就直接在 App 内打开
                    val resolved = DoubanRouter.resolveAppUrl(url)
                    if (resolved != null) {
                        val inner = DoubanRouter.toFullDoubanUrl(resolved)
                        // 推迟到本次导航回调返回后再动手，避免在 shouldOverrideUrlLoading 里重入 WebView
                        view.post {
                            if (DoubanRouter.isTopicUrl(inner) && layer != "detail") {
                                openDetailPage(inner)
                            } else {
                                loadDoubanUrl(view, inner)
                            }
                        }
                    } else {
                        Toast.makeText(this@MainActivity, "这个链接只能在豆瓣 App 里打开", Toast.LENGTH_SHORT).show()
                    }
                    return true
                }
                if (wasLoginByLayer[layer] == true && !DoubanRouter.isLoginPage(url)) {
                    wasLoginByLayer[layer] = false
                    scheduleCookieFlush()
                }
                if (DoubanRouter.isDoubanFeedHome(url)) {
                    when (layer) {
                        "detail" -> closeDetailPage()
                        else -> {
                            setUa(view, desktopUserAgent)
                            view.loadUrl(DoubanRouter.GROUP_HOME)
                        }
                    }
                    return true
                }
                val full = DoubanRouter.toFullDoubanUrl(url)
                // 在底层列表页或私信里点进具体帖子时，压入上层 detailWebView，保留底层列表滚动位置！
                // 用户自己在详情层里点链接（楼里点引用、点组名…）：这是一次真实的层内导航
                if (layer == "detail") detailUserNavigated = true
                if (layer != "detail" && DoubanRouter.isTopicUrl(full)) {
                    // 不开新 Tab、不切换底栏：返回时原样回到点进来时那一页
                    openDetailPage(full)
                    return true
                }
                if (full != url) {
                    setUa(view, desiredUaFor(full))
                    view.loadUrl(full)
                    return true
                }
                if (DoubanRouter.isDoubanHost(url)) {
                    val targetUa = desiredUaFor(url)
                    if (view.settings.userAgentString != targetUa) {
                        setUa(view, targetUa)
                        lastUaSwitchedUrl[layer] = url
                        view.loadUrl(url)
                        return true
                    }
                    return false
                }
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    // 原网页模式下点击豆瓣图床原图链接（*.doubanio.com）：直接在应用内灯箱预览（支持一键保存原图）或直连下载进相册，避免外跳浏览器因缺 Referer 触发 418 防盗链
                    if (DoubanRouter.isDoubanCdnImage(url)) {
                        val qUrl = org.json.JSONObject.quote(url)
                        view.evaluateJavascript(
                            "(function(){if(window.__daOpenLightbox){window.__daOpenLightbox($qUrl);return 'lb';}return '';})();"
                        ) { res ->
                            if (res == null || !res.contains("lb")) {
                                bridgeHost.downloadFromWebView(url, view.settings.userAgentString, null, "image/*")
                            }
                        }
                        return true
                    }
                    // 第三方链接：**不在 App 内跳转，也不另开页面**。
                    // 停下来问一句「打开吗」，确认后才用系统默认浏览器打开。
                    promptThirdPartyLink(view, url)
                    return true
                }
                // 其它 scheme（mailto/tel/intent…）直接交给系统
                openExternal(url)
                return true
            }

            /**
             * 观察所有子请求：把 douban 域名的 POST/PUT 记下来。
             *
             * 为什么要在这层记：网页里的上传器可能跑在 iframe / worker 里，
             * JS 侧包 fetch/XHR 抓不到；WebView 的请求拦截则一定能看到。
             * 只记方法与 URL，不碰请求体和响应体。
             */
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val uri = request.url
                val path = uri.path.orEmpty()
                if (path.startsWith("/__da_assets__/web/")) {
                    val rel = path.removePrefix("/__da_assets__/")
                    if (!rel.contains("..") && rel.startsWith("web/")) {
                        return try {
                            val stream = assets.open(rel)
                            val mime = when {
                                rel.endsWith(".js") -> "application/javascript"
                                rel.endsWith(".css") -> "text/css"
                                rel.endsWith(".html") -> "text/html"
                                rel.endsWith(".json") -> "application/json"
                                rel.endsWith(".png") -> "image/png"
                                rel.endsWith(".svg") -> "image/svg+xml"
                                else -> "application/octet-stream"
                            }
                            WebResourceResponse(
                                mime,
                                "utf-8",
                                200,
                                "OK",
                                mapOf(
                                    "Cache-Control" to "public, max-age=86400",
                                    "Access-Control-Allow-Origin" to "*"
                                ),
                                stream
                            )
                        } catch (_: Exception) {
                            null
                        }
                    }
                }
                val host = uri.host?.lowercase().orEmpty()
                if (host in BLOCKED_TRACKER_HOSTS || path.startsWith("/dale-online/")) {
                    return WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        204,
                        "No Content",
                        emptyMap(),
                        java.io.ByteArrayInputStream(ByteArray(0))
                    )
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                bridgeHost.setOverlayOpen(layer, false)
                bridgeHost.setPullGesture(layer, false)
                val isLoginNow = DoubanRouter.isLoginPage(url)
                if (wasLoginByLayer[layer] == true && !isLoginNow) {
                    // 离开登录页的瞬间把新 Cookie 异步落盘；about:blank（关详情层）也走这里
                    wasLoginByLayer[layer] = false
                    scheduleCookieFlush()
                }
                wasLoginByLayer[layer] = isLoginNow
                if (url == "about:blank") return
                // 详情层：只要不是用户自己点的跳转（302 / 页面自己跳），就把入口地址跟进成最终地址
                if (layer == "detail" && !detailUserNavigated) detailEntryUrl = url
                beginContentLoad(layer, url)
                val curToken = loadTokens[layer] ?: 0
                if (DoubanRouter.isDoubanFeedHome(url)) {
                    injectedTokens[layer] = curToken
                    view.stopLoading()
                    if (layer == "detail") {
                        closeDetailPage()
                    } else {
                        setUa(view, desktopUserAgent)
                        view.loadUrl(DoubanRouter.GROUP_HOME)
                    }
                    return
                }
                val full = DoubanRouter.toFullDoubanUrl(url)
                if (full != url) {
                    injectedTokens[layer] = curToken
                    view.stopLoading()
                    setUa(view, desiredUaFor(full))
                    view.loadUrl(full)
                    return
                }
                if (DoubanRouter.isDoubanHost(url)) {
                    val targetUa = desiredUaFor(url)
                    if (view.settings.userAgentString != targetUa && lastUaSwitchedUrl[layer] != url) {
                        lastUaSwitchedUrl[layer] = url
                        injectedTokens[layer] = curToken
                        view.stopLoading()
                        setUa(view, targetUa)
                        view.loadUrl(url)
                        return
                    }
                }
                lastUaSwitchedUrl.remove(layer)
                if (isActiveLayer(layer)) {
                    updateTopBarForUrl(url, view.title)
                }
            }

            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                swipe.isRefreshing = false
                if (url == "about:blank") return

                // 详情层的入口页清一次历史：返回键于是在入口页上直接整层退出，
                // 而不是先回退到一个 blank 页、再按一次才关掉（原来那份「回退两次」就是这里漏的）
                if (layer == "detail" && !detailEntryCleared && samePage(url, detailEntryUrl)) {
                    view.post {
                        // 只有 post 真正执行、且页面仍停在入口页时才清历史并置位；
                        // 中间若被导航打断，标志保持 false，回到入口页时会再试
                        if (!detailEntryCleared && samePage(view.url ?: "", detailEntryUrl)) {
                            detailEntryCleared = true
                            view.clearHistory()
                        }
                    }
                }

                if (isActiveLayer(layer)) {
                    updateTopBarForUrl(url, view.title)
                }
                if (DoubanRouter.isDoubanHost(url) && hasContentAppAsset) {
                    injectContentAppIfNeeded(layer, view, url, "finish")
                } else if (url.startsWith("http://") || url.startsWith("https://")) {
                    // 第三方页面没有准原生界面：强制移动版视口 + 宽度自适应，然后放出来
                    view.evaluateJavascript(MOBILE_FIT_JS, null)
                    uiHandler.postDelayed({ finishContentLoad(layer) }, 90)
                }
            }
        }
    }

    private fun buildDoubanChromeClient(layer: String): WebChromeClient {
        return object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                if (!isActiveLayer(layer)) return
                progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
                progressBar.progress = newProgress
            }

            override fun onReceivedTitle(view: WebView, title: String?) {
                super.onReceivedTitle(view, title)
                if (!isOptionsVisible() && isActiveLayer(layer)) {
                    updateTopBarForUrl(view.url ?: "", title)
                }
            }

            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                return launchFileChooser(filePathCallback, fileChooserParams)
            }

        }
    }

    private fun isActiveLayer(layer: String): Boolean {
        if (isOptionsVisible()) return false
        if (swipeDetail.visibility == View.VISIBLE) return layer == "detail"
        if (swipeMine.visibility == View.VISIBLE) return layer == "mine"
        return layer == "main"
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebViews() {
        bridgeSupported = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)
        if (!bridgeSupported) {
            Log.w("DoubanAi", "系统 WebView 不支持 WEB_MESSAGE_LISTENER，原生消息桥已禁用")
            bottomNav.menu.findItem(R.id.nav_ai)?.isVisible = false
            Toast.makeText(this, "系统 WebView 版本过旧，请更新 Android System WebView 后重开应用", Toast.LENGTH_LONG).show()
        }
        // 1. Engine（仅含 AI 完整版创建；纯豆瓣浏览器变体完全不初始化后台引擎 WebView）
        engineWebView?.let { eng ->
            configureBaseSettings(eng)
            eng.layoutParams = FrameLayout.LayoutParams(1, 1)
            eng.alpha = 0f
            eng.visibility = View.INVISIBLE
            (swipeRefresh.parent as? android.view.ViewGroup)?.addView(eng, 0)
            installNativeBridge(eng, "engine")
            eng.webViewClient = object : WebViewClient() {
                override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                    super.onPageStarted(view, url, favicon)
                    bridgeHost.engineReady = false
                }

                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
            }
        }

        // 2. Options（AI 设置 Tab，仅含 AI 完整版创建）
        optionsWebView?.let { opt ->
            configureBaseSettings(opt)
            installNativeBridge(opt, "options")
            opt.webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val url = request.url.toString()
                    if (url.startsWith("https://appassets.androidplatform.net/")) return false
                    openExternal(url)
                    return true
                }
            }
            opt.webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView,
                    filePathCallback: ValueCallback<Array<Uri>>,
                    fileChooserParams: FileChooserParams
                ): Boolean {
                    return launchFileChooser(filePathCallback, fileChooserParams)
                }
            }
        }

        // 3. 底层主列表 WebView（小组首页 / 组内帖子列表）
        configureBaseSettings(mainWebView)
        installBootMask(mainWebView)
        mobileUserAgent = mainWebView.settings.userAgentString
        setUa(mainWebView, desktopUserAgent)
        installNativeBridge(mainWebView, "main")
        mainWebView.webViewClient = buildDoubanWebClient(layer = "main", swipe = swipeRefresh)
        mainWebView.webChromeClient = buildDoubanChromeClient(layer = "main")
        swipeRefresh.setOnChildScrollUpCallback { _, _ ->
            bridgeHost.mainPullGesture || bridgeHost.mainOverlayOpen || mainWebView.scrollY > 0
        }
        swipeRefresh.setColorSchemeColors(ContextCompat.getColor(this, R.color.douban_green))
        swipeRefresh.setOnRefreshListener { mainWebView.reload() }

        // 4. 上层帖子详情 WebView（无白屏返回）
        configureBaseSettings(detailWebView)
        installBootMask(detailWebView)
        setUa(detailWebView, desktopUserAgent)
        installNativeBridge(detailWebView, "detail")
        detailWebView.webViewClient = buildDoubanWebClient(layer = "detail", swipe = swipeDetail)
        detailWebView.webChromeClient = buildDoubanChromeClient(layer = "detail")
        swipeDetail.setOnChildScrollUpCallback { _, _ ->
            bridgeHost.detailPullGesture || bridgeHost.detailOverlayOpen || detailWebView.scrollY > 0
        }
        swipeDetail.setColorSchemeColors(ContextCompat.getColor(this, R.color.douban_green))
        swipeDetail.setOnRefreshListener { detailWebView.reload() }

        // 5. 「我的」WebView（豆列 / 获赞 / 收到回复）：独立一层，切走再回来不重载
        configureBaseSettings(mineWebView)
        installBootMask(mineWebView)
        setUa(mineWebView, desktopUserAgent)
        installNativeBridge(mineWebView, "mine")
        mineWebView.webViewClient = buildDoubanWebClient(layer = "mine", swipe = swipeMine)
        mineWebView.webChromeClient = buildDoubanChromeClient(layer = "mine")
        swipeMine.setOnChildScrollUpCallback { _, _ ->
            bridgeHost.minePullGesture || bridgeHost.mineOverlayOpen || mineWebView.scrollY > 0
        }
        swipeMine.setColorSchemeColors(ContextCompat.getColor(this, R.color.douban_green))
        swipeMine.setOnRefreshListener { mineWebView.reload() }
    }

    /** 这些页面才值得显示骨架；登录/注册/第三方一律直接显示原页面 */
    private fun shouldShowSkeleton(url: String): Boolean {
        if (url.isBlank() || url == "about:blank") return false
        if (url.startsWith("https://appassets.androidplatform.net/")) return false
        if (!DoubanRouter.isDoubanHost(url)) return false
        if (DoubanRouter.isLoginPage(url)) return false
        return true
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    /** 一块占位条（圆角），颜色在 applyShellTheme 里统一刷 */
    private fun skeletonBlock(heightDp: Int, widthRatio: Float): View {
        val v = View(this)
        val bg = android.graphics.drawable.GradientDrawable()
        bg.cornerRadius = dp(8).toFloat()
        bg.setColor(Color.parseColor("#E3E6EA"))
        v.background = bg
        val lp = LinearLayout.LayoutParams(0, dp(heightDp))
        lp.weight = widthRatio
        lp.topMargin = dp(10)
        v.layoutParams = lp
        skeletonBlocks.add(v)
        return v
    }

    private fun showSkeleton(on: Boolean) {
        val parent = swipeRefresh.parent as? android.view.ViewGroup ?: return
        val box = skeleton ?: LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(18), dp(14), dp(14))
            visibility = View.GONE
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            // 标题条 + 3 张卡片
            addView(skeletonBlock(22, 0.62f))
            repeat(3) { addView(skeletonBlock(86, 1f)) }
            parent.addView(this)
            skeleton = this
            applyShellTheme(currentTheme, force = true)
        }
        box.visibility = if (on) View.VISIBLE else View.GONE
    }

    private fun openDetailPage(url: String) {
        // 记住「底下原来是哪一层」：从私信点进楼，返回就该回到私信，而不是被拽回小组
        detailOriginLayer = if (swipeMine.visibility == View.VISIBLE) "mine" else "main"
        detailEntryUrl = url
        detailEntryCleared = false
        detailUserNavigated = false
        optionsWebView?.visibility = View.GONE
        swipeDetail.visibility = View.VISIBLE
        // 「我的」层显示时被 bringToFront 过，详情层必须重新提到最上面才盖得住
        swipeDetail.bringToFront()
        swipeDetail.alpha = 0f
        swipeDetail.translationX = resources.displayMetrics.widthPixels * 0.18f
        swipeDetail.animate().alpha(1f).translationX(0f).setDuration(150).start()
        btnSearch.visibility = View.VISIBLE
        btnUaMode.visibility = View.VISIBLE
        loadDoubanUrl(detailWebView, url)
        updateTopBarForUrl(url, "加载中…")
        applyShellTheme(currentTheme)
        syncWebViewLifecycle()
    }

    /** 详情页是不是「还在入口那一页上」（是的话返回键应该整层退出，而不是回退到一个空白页） */
    private fun samePage(a: String, b: String): Boolean {
        if (a.isEmpty() || b.isEmpty()) return false
        fun norm(u: String): String = u.trim().removeSuffix("/").substringBefore('#').replace("?start=0&", "?").replace("?start=0", "")
        return norm(a) == norm(b)
    }

    /** 两个地址是不是同一栋楼（只看 /group/topic/<id>，分页参数不算另一页） */
    private fun sameThread(a: String, b: String): Boolean {
        val re = Regex("/group/topic/(\\d+)")
        val ida = re.find(a)?.groupValues?.getOrNull(1) ?: return false
        val idb = re.find(b)?.groupValues?.getOrNull(1) ?: return false
        return ida == idb
    }

    private fun layerView(layer: String): WebView = when (layer) {
        "detail" -> detailWebView
        "mine" -> mineWebView
        else -> mainWebView
    }

    /** 注入准原生引导脚本（同源 <script src> 命中 V8 CodeCache 字节码缓存，极端 CSP 回退 evalAsset） */
    private fun injectContentAppIfNeeded(layer: String, view: WebView, url: String, source: String) {
        if (!bridgeSupported || !DoubanRouter.isDoubanHost(url) || !hasContentAppAsset) return
        if (DoubanRouter.isDoubanFeedHome(url)) return
        val token = loadTokens[layer] ?: 0
        if (token <= 0 || injectedTokens[layer] == token) return
        injectedTokens[layer] = token
        loadTriggerSource[layer] = source
        val readerOnlyFlag = !BuildConfig.ENABLE_AI
        // 同步 getter（getDarkMode/getNativeUiMode/getResponsiveMode/getAppVersion）读这个缓存；
        // 必须在 content-app.js 执行前写入，后续模式变化由 pushHostState 更新
        val stateJs = "window.__DA_HOST_STATE__={darkMode:${bridgeHost.isDarkMode}," +
            "nativeUiMode:${bridgeHost.isNativeUiMode}," +
            "responsiveMode:${bridgeHost.isResponsiveMode}," +
            "appVersion:${org.json.JSONObject.quote(BuildConfig.VERSION_NAME)}};"
        val bootJs =
            "(function(){$stateJs" +
                "window.__DA_ROLE__='$layer';window.__DA_ASSET_VER__='$assetVersionTag';window.__DA_READER_ONLY__=$readerOnlyFlag;" +
                "if(window.__DA_CLIENT_BOOTED__||document.getElementById('da-app-entry'))return;" +
                "var s=document.createElement('script');s.id='da-app-entry';" +
                "s.src='/__da_assets__/web/content-app.js?v=$assetVersionTag';" +
                "s.onerror=function(){s.remove();try{var n=window.__DA_NATIVE__;if(n&&n.postMessage)n.postMessage(JSON.stringify({m:'evalAsset',a:['content-app.js']}));}catch(e){}};" +
                "(document.head||document.documentElement).appendChild(s);})();"
        view.evaluateJavascript(bootJs, null)
    }

    /** 开始加载一层：先透明，等准原生界面就绪再淡入 */
    private fun beginContentLoad(layer: String, url: String = "") {
        val token = (loadTokens[layer] ?: 0) + 1
        loadTokens[layer] = token
        injectedTokens.remove(layer)
        loadTriggerSource.remove(layer)
        loadStartedAt[layer] = SystemClock.elapsedRealtime()
        if (!bridgeSupported) {
            // 旧 WebView 没有消息桥：不注入脚本，也不把页面藏起来（否则会一直白屏）
            if (isActiveLayer(layer)) showSkeleton(false)
            val view = layerView(layer)
            if (view.alpha < 1f) {
                view.animate().cancel()
                view.alpha = 1f
            }
            return
        }
        // 登录 / 注册 / 第三方页面不挂骨架：那些页面本身就是我们要让用户看到的
        // 只有当前可见层才能控制全局骨架，避免后台层加载完成把前台骨架提前收掉
        if (isActiveLayer(layer)) {
            showSkeleton(layer != "options" && shouldShowSkeleton(url))
        }
        val view = layerView(layer)
        view.animate().cancel()
        view.alpha = 0f
        // 兜底：脚本没注入成功（比如第三方页面、注入被拦）也不能一直白着
        uiHandler.postDelayed({
            if (loadTokens[layer] == token) revealLayer(layer, token)
        }, 6000)
    }

    private fun finishContentLoad(layer: String) {
        // 只接受「当前这次加载已注入脚本后」的回调，旧文档迟到的 contentReady 不能揭开新页面
        val token = loadTokens[layer] ?: 0
        if (token <= 0 || injectedTokens[layer] != token) return
        val started = loadStartedAt[layer]
        if (started != null) {
            val ms = SystemClock.elapsedRealtime() - started
            val src = loadTriggerSource[layer] ?: "finish"
            layerView(layer).evaluateJavascript("window.__daRecordTiming?.('$layer', $ms, '$src');", null)
        }
        revealLayer(layer, token)
    }

    private fun revealLayer(layer: String, token: Int) {
        if (token != (loadTokens[layer] ?: 0)) return
        if (isActiveLayer(layer)) showSkeleton(false)
        val view = layerView(layer)
        if (view.alpha >= 1f) return
        view.animate().alpha(1f).setDuration(110).start()
    }

    private fun closeDetailPage() {
        if (swipeDetail.visibility != View.VISIBLE) return
        bridgeHost.setOverlayOpen("detail", false)
        bridgeHost.setPullGesture("detail", false)
        swipeDetail.visibility = View.GONE
        progressBar.visibility = View.GONE
        detailWebView.stopLoading()
        detailWebView.loadUrl("about:blank")
        detailWebView.clearHistory()
        detailEntryUrl = ""
        detailEntryCleared = false
        // 回到原来那一层：私信就在私信，小组就在小组，页面与滚动位置都不动；
        // showMineTab() / showGroupTab() 内部已按目标层更新顶栏、主题与 WebView 生命周期
        val targetOrigin = detailOriginLayer
        detailOriginLayer = "main"
        when (targetOrigin) {
            "mine" -> showMineTab()
            else -> showGroupTab()
        }
    }

    private fun launchFileChooser(
        cb: ValueCallback<Array<Uri>>,
        params: WebChromeClient.FileChooserParams
    ): Boolean {
        fileChooserCallback?.onReceiveValue(null)
        fileChooserCallback = cb
        return try {
            fileChooserLauncher.launch(params.createIntent())
            true
        } catch (_: Exception) {
            fileChooserCallback = null
            Toast.makeText(this, "无法打开文件选择器", Toast.LENGTH_SHORT).show()
            false
        }
    }

    private fun setupNavigation(uiPrefs: android.content.SharedPreferences) {
        updateLayoutModeLabel()

        btnBack.setOnClickListener {
            handleStepBack()
        }

        btnBackGroup.setOnClickListener {
            if (swipeDetail.visibility == View.VISIBLE) {
                closeDetailPage()
                return@setOnClickListener
            }
            bottomNav.selectedItemId = R.id.nav_group
            showGroupTab()
            loadDoubanUrl(mainWebView, DoubanRouter.GROUP_HOME)
        }

        btnSearch.setOnClickListener {
            showSearchDialog()
        }

        btnUaMode.setOnClickListener {
            isNativeUiMode = !isNativeUiMode
            uiPrefs.edit().putBoolean("native_ui_mode", isNativeUiMode).apply()
            bridgeHost.isNativeUiMode = isNativeUiMode
            updateLayoutModeLabel()
            pushHostState(mainWebView, detailWebView, mineWebView)
            mainWebView.evaluateJavascript("window.__daSetNativeUi?.($isNativeUiMode);", null)
            detailWebView.evaluateJavascript("window.__daSetNativeUi?.($isNativeUiMode);", null)
            mineWebView.evaluateJavascript("window.__daSetNativeUi?.($isNativeUiMode);", null)
            Toast.makeText(
                this,
                if (isNativeUiMode) "已切回准原生界面" else "已切到原网页（支持完整表单/传图）",
                Toast.LENGTH_SHORT
            ).show()
        }

        btnRefresh.setOnClickListener {
            when {
                isOptionsVisible() -> optionsWebView?.reload()
                swipeMine.visibility == View.VISIBLE -> mineWebView.reload()
                // 详情层如果是楼内页：刷新按钮 = 把缓存里的页全部载入（不发请求、不丢进度）；
                // 不是楼内页（豆列 / 账号设置等）才整页重载。
                swipeDetail.visibility == View.VISIBLE ->
                    detailWebView.evaluateJavascript(
                        "(function(){if(window.__daLoadAllCached){window.__daLoadAllCached();}else{location.reload();}})();",
                        null
                    )
                else -> mainWebView.reload()
            }
        }

        bottomNav.setOnItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_group -> {
                    lastWebTabId = R.id.nav_group
                    // 点底栏就是「我要看列表」：先退出上层详情，再回小组
                    if (swipeDetail.visibility == View.VISIBLE) closeDetailPage()
                    showGroupTab()
                    val cur = mainWebView.url ?: ""
                    if (cur.isBlank() || cur == "about:blank") {
                        loadDoubanUrl(mainWebView, DoubanRouter.GROUP_HOME)
                    }
                    true
                }
                R.id.nav_mine -> {
                    lastWebTabId = R.id.nav_mine
                    if (swipeDetail.visibility == View.VISIBLE) closeDetailPage()
                    showMineTab()
                    true
                }

                R.id.nav_ai -> {
                    if (!BuildConfig.ENABLE_AI) return@setOnItemSelectedListener false
                    showOptionsTab("")
                    true
                }
                else -> false
            }
        }

        bottomNav.setOnItemReselectedListener { item ->
            when (item.itemId) {
                R.id.nav_group -> {
                    if (isOptionsVisible()) {
                        showGroupTab()
                        return@setOnItemReselectedListener
                    }
                    if (swipeDetail.visibility == View.VISIBLE) {
                        closeDetailPage()
                        return@setOnItemReselectedListener
                    }
                    val cur = mainWebView.url ?: ""
                    if (!cur.startsWith(DoubanRouter.GROUP_HOME)) {
                        loadDoubanUrl(mainWebView, DoubanRouter.GROUP_HOME)
                    }
                }
                R.id.nav_mine -> {
                    if (swipeMine.visibility == View.VISIBLE) mineWebView.reload()
                }

            }
        }
    }

    private fun showGroupTab() {
        optionsWebView?.visibility = View.GONE
        swipeMine.visibility = View.GONE
        swipeRefresh.visibility = View.VISIBLE
        btnSearch.visibility = View.VISIBLE
        btnUaMode.visibility = View.VISIBLE
        val activeView = if (swipeDetail.visibility == View.VISIBLE) detailWebView else mainWebView
        updateTopBarForUrl(activeView.url ?: "", activeView.title)
        applyShellTheme(currentTheme)
        syncWebViewLifecycle()
        if (swipeDetail.visibility != View.VISIBLE) {
            mainWebView.evaluateJavascript("window.__daGroupResume?.();", null)
        }
        mineWebView.evaluateJavascript("window.__daApplyTheme&&window.__daApplyTheme();", null)
    }

    /** 「我的」Tab：豆列 / 获赞 / 收到回复，一个独立 WebView 一层，切走再回来不重载 */
    private fun showMineTab() {
        optionsWebView?.visibility = View.GONE
        swipeDetail.visibility = View.GONE
        swipeRefresh.visibility = View.GONE
        swipeMine.visibility = View.VISIBLE
        swipeMine.bringToFront()
        btnSearch.visibility = View.VISIBLE
        btnUaMode.visibility = View.VISIBLE
        btnBackGroup.visibility = View.GONE
        syncWebViewLifecycle()
        // 只在从没加载过时才铺首页；切走再切回来保持离开时的页面与滚动位置
        val cur = mineWebView.url ?: ""
        if (cur.isBlank() || cur == "about:blank") {
            loadDoubanUrl(mineWebView, DoubanRouter.NOTICE_HOME)
            updateTopBarForUrl(DoubanRouter.NOTICE_HOME, null)
        } else {
            updateTopBarForUrl(cur, mineWebView.title)
        }
        applyShellTheme(currentTheme)
        mineWebView.evaluateJavascript("window.__daApplyTheme&&window.__daApplyTheme();", null)
        mineWebView.evaluateJavascript("window.__daMineResume?.();", null)
    }


    private fun showOptionsTab(hash: String) {
        if (!BuildConfig.ENABLE_AI) return
        if (!bridgeSupported) {
            Toast.makeText(this, "系统 WebView 版本过旧，AI 设置不可用，请更新 Android System WebView", Toast.LENGTH_LONG).show()
            return
        }
        val opt = optionsWebView ?: return
        val wasLoaded = optionsLoaded
        swipeMine.visibility = View.GONE
        opt.visibility = View.VISIBLE
        opt.bringToFront()
        btnSearch.visibility = View.GONE
        btnUaMode.visibility = View.GONE
        btnBackGroup.visibility = View.GONE
        btnBack.alpha = 1f
        tvTitle.text = getString(R.string.tab_ai)
        applyShellTheme(currentTheme)
        syncWebViewLifecycle()
        ensureOptionsLoaded(hash)
        if (!wasLoaded) return
        if (hash.isNotBlank()) {
            opt.evaluateJavascript("window.location.hash='#$hash';", null)
        }
        // 主题可能在爬楼界面里改过了：设置页是常驻 WebView，切回来时让它重新套一次
        opt.evaluateJavascript("window.__DA_APPLY_THEME__&&window.__DA_APPLY_THEME__();", null)
        // 思考档位等配置也可能在浮层面板里改过：切回设置页时同步一次最新配置，避免界面与实际存储脱节
        opt.evaluateJavascript("window.__DA_SYNC_CONFIG__&&window.__DA_SYNC_CONFIG__();", null)
        // 兜底：如果切进来发现还在“读取中…”，自动再触发一次加载
        opt.evaluateJavascript(
            "(function(){var el=document.getElementById('saved-list');if(el&&el.textContent.indexOf('读取中')>=0&&document.querySelectorAll('.pv-item').length===0){location.reload();}})();",
            null
        )
    }

    private fun showSearchDialog() {
        val density = resources.displayMetrics.density
        val padH = (20 * density).toInt()
        val padV = (12 * density).toInt()

        val input = EditText(this).apply {
            hint = getString(R.string.search_dialog_hint)
            isSingleLine = true
            imeOptions = EditorInfo.IME_ACTION_SEARCH
        }
        val box = FrameLayout(this).apply {
            setPadding(padH, padV, padH, 0)
            addView(input)
        }

        fun go(searchTopics: Boolean, dialog: AlertDialog) {
            val q = input.text?.toString()?.trim().orEmpty()
            if (q.isEmpty()) {
                Toast.makeText(this, getString(R.string.search_need_keyword), Toast.LENGTH_SHORT).show()
                return
            }
            dialog.dismiss()
            closeDetailPage()
            bottomNav.selectedItemId = R.id.nav_group
            showGroupTab()
            loadDoubanUrl(mainWebView, DoubanRouter.groupSearchUrl(q, searchTopics))
        }

        val dialog = AlertDialog.Builder(this)
            .setTitle(R.string.search_dialog_title)
            .setView(box)
            .setPositiveButton(R.string.search_dialog_group, null)
            .setNeutralButton(R.string.search_dialog_topic, null)
            .setNegativeButton("取消", null)
            .create()

        dialog.setOnShowListener {
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener { go(false, dialog) }
            dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener { go(true, dialog) }
            input.requestFocus()
        }
        input.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                go(false, dialog)
                true
            } else {
                false
            }
        }
        dialog.window?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE)
        dialog.show()
    }

    private fun updateLayoutModeLabel() {
        btnUaMode.text = getString(if (isNativeUiMode) R.string.mode_native else R.string.mode_responsive)
    }

    private fun updateTopBarForUrl(url: String, pageTitle: String?) {
        if (isOptionsVisible()) return
        val cleanTitle = pageTitle
            ?.replace(Regex("""\s*\(豆瓣\)\s*$"""), "")
            ?.trim()
            ?.takeIf { it.isNotBlank() && !it.startsWith("http") && it != "about:blank" }

        tvTitle.text = cleanTitle ?: when {
            url.contains("/doumail") -> getString(R.string.tab_doumail)
            url.contains("/notification") || url.contains("/reply_notify") -> getString(R.string.tab_mine)
            url.contains("/accounts") || url.contains("/settings") -> getString(R.string.tab_account)
            else -> getString(R.string.tab_group)
        }

        val isTempPage = DoubanRouter.isDoubanHost(url) && !DoubanRouter.isCoreZone(url)
        btnBackGroup.visibility = if (isTempPage) View.VISIBLE else View.GONE
        val canStepBack = when {
            swipeMine.visibility == View.VISIBLE -> true
            swipeDetail.visibility == View.VISIBLE -> true
            else -> mainWebView.canGoBack()
        }
        btnBack.alpha = if (canStepBack) 1f else 0.35f
    }

    /** 上一次弹过提示的链接，避免 shouldOverrideUrlLoading 连续触发弹两次 */
    private var lastThirdPartyPrompt: String = ""
    private var lastThirdPartyAt = 0L

    /**
     * 第三方链接确认提示。
     *
     * 优先让页面里的 JS 弹（风格统一、可测试）；页面上没有这个入口时退回原生对话框。
     * 只有用户点了「打开」才用系统默认浏览器打开，取消就什么都不做。
     */
    private fun promptThirdPartyLink(view: WebView, url: String) {
        val now = System.currentTimeMillis()
        if (url == lastThirdPartyPrompt && now - lastThirdPartyAt < 1500) return
        lastThirdPartyPrompt = url
        lastThirdPartyAt = now

        // 一律用原生对话框：不再依赖页面里的 JS（页面没注入时就会「什么都没发生」）
        val host = try {
            Uri.parse(url).host ?: url
        } catch (_: Exception) {
            url
        }
        AlertDialog.Builder(this)
            .setTitle("探测到第三方链接")
            .setMessage(host + "\n\n" + url)
            .setPositiveButton("用浏览器打开") { _, _ -> openExternal(url) }
            .setNegativeButton("取消", null)
            .show()
    }

    private fun openExternal(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {
            Toast.makeText(this, "无法打开链接", Toast.LENGTH_SHORT).show()
        }
    }

    /** 当前活跃层是否还有 JS 浮层等着被关（回复抽屉 / 灯箱 / AI 面板 / 翻页栅格） */
    private fun activeLayerHasJsOverlay(): Boolean {
        if (isOptionsVisible()) return false
        return when {
            swipeDetail.visibility == View.VISIBLE -> bridgeHost.detailOverlayOpen
            swipeMine.visibility == View.VISIBLE -> bridgeHost.mineOverlayOpen
            else -> bridgeHost.mainOverlayOpen
        }
    }

    private fun activeLayerView(): WebView = when {
        isOptionsVisible() -> optionsWebView ?: mainWebView
        swipeDetail.visibility == View.VISIBLE -> detailWebView
        swipeMine.visibility == View.VISIBLE -> mineWebView
        else -> mainWebView
    }

    private fun isGroupHomeUrl(url: String): Boolean {
        val path = Uri.parse(url).path?.lowercase() ?: return false
        return path == "/group/mine" || path == "/group/mine/" ||
            (path.startsWith("/group/people/") && path.endsWith("/joins")) ||
            path == "/group" || path == "/group/"
    }

    /**
     * 返回键的优先级（对齐原版豆瓣 App 与安卓直觉）：
     *
     *  1. AI 设置 Tab → 回上一个网页 Tab
     *  2. 任何开着的浮层（回复抽屉 / 灯箱 / AI 面板 / 翻页栅格）→ 只关浮层，页面不动
     *  3. 帖子详情层 → 层内有历史就回退，已经在入口页就整层退出到原来那一层
     *  4. 私信 / 豆瓣设置层 → 有历史就回退，没有就回小组
     *  5. 小组层 → 有历史就回退，没有就先回小组首页
     *  6. 真正到底了 → 连按两次才退出（第一次给了「再按一次退出」提示）
     */
    private fun handleStepBack(): Boolean {
        if (isOptionsVisible()) {
            bottomNav.selectedItemId = lastWebTabId
            return true
        }
        if (activeLayerHasJsOverlay()) {
            activeLayerView().evaluateJavascript("window.__daBack?.();", null)
            return true
        }
        if (swipeDetail.visibility == View.VISIBLE) {
            val cur = detailWebView.url ?: ""
            // 还在入口页（含它的重定向，例如 /accounts/ → accounts.douban.com/passport/setting）
            // 或同一栋楼的另一页 → 整层退出；真的点进过别的页面才回退历史
            val atEntry = samePage(cur, detailEntryUrl) || sameThread(cur, detailEntryUrl)
            if (detailWebView.canGoBack() && !atEntry) {
                detailWebView.goBack()
            } else {
                closeDetailPage()
            }
            return true
        }
        if (swipeMine.visibility == View.VISIBLE) {
            if (mineWebView.canGoBack()) {
                mineWebView.goBack()
                return true
            }
            // 「我的」根页面同样：不自动跳小组，直接走「再按一次退出」
            return confirmExit()
        }
        val cur = mainWebView.url ?: ""
        if (mainWebView.canGoBack()) {
            mainWebView.goBack()
            return true
        }
        if (cur.isNotBlank() && cur != "about:blank" && !isGroupHomeUrl(cur)) {
            loadDoubanUrl(mainWebView, DoubanRouter.GROUP_HOME)
            return true
        }
        return confirmExit()
    }

    /** 根页面按返回：连按两次才退出（不切 tab） */
    private fun confirmExit(): Boolean {
        val now = System.currentTimeMillis()
        if (now - lastBackPressedAt > 2000L) {
            lastBackPressedAt = now
            Toast.makeText(this, getString(R.string.back_again_to_exit), Toast.LENGTH_SHORT).show()
            return true
        }
        return false
    }

    private fun setupBackHandler() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (handleStepBack()) return
                isEnabled = false
                onBackPressedDispatcher.onBackPressed()
            }
        })
    }

    private fun maybeAskNotificationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
}
