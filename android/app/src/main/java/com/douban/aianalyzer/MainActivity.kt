package com.douban.aianalyzer

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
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
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewAssetLoader
import com.google.android.material.bottomnavigation.BottomNavigationView

class MainActivity : AppCompatActivity() {

    private lateinit var mainWebView: WebView
    private lateinit var optionsWebView: WebView
    private lateinit var engineWebView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var progressBar: ProgressBar
    private lateinit var bottomNav: BottomNavigationView

    private lateinit var btnBack: ImageButton
    private lateinit var tvTitle: TextView
    private lateinit var btnBackGroup: TextView
    private lateinit var btnSearch: ImageButton
    private lateinit var btnUaMode: TextView
    private lateinit var btnRefresh: ImageButton

    private lateinit var bridgeHost: BridgeHost
    private lateinit var assetLoader: WebViewAssetLoader
    private var contentAppJs: String = ""

    /** 默认开启「手机单栏自适应」；关闭时呈现电脑原版缩放视图 */
    private var isResponsiveMode = true

    private var mobileUserAgent = ""
    /** 桌面 Chrome UA：www.douban.com 在 Mobile UA 下会隐藏帖子回帖、豆邮 404、账号设置页引导下载 App */
    private val desktopUserAgent =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    private var lastUaSwitchedUrl = ""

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

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val uiPrefs = getSharedPreferences("da_ui_prefs", MODE_PRIVATE)
        isResponsiveMode = uiPrefs.getBoolean("responsive_mode", true)

        contentAppJs = assets.open("web/content-app.js").bufferedReader().use { it.readText() }
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        bindViews()
        setupBridge()
        setupWebViews()
        setupNavigation(uiPrefs)
        setupBackHandler()
        maybeAskNotificationPermission()

        engineWebView.loadUrl(DoubanRouter.ENGINE_URL)
        optionsWebView.loadUrl(DoubanRouter.OPTIONS_URL)

        val sharedUrl = extractIntentUrl(intent)
        loadDoubanUrl(sharedUrl ?: DoubanRouter.GROUP_HOME)
    }

    private fun desiredUaFor(url: String): String =
        if (DoubanRouter.isLoginPage(url)) mobileUserAgent else desktopUserAgent

    private fun setUa(view: WebView, ua: String) {
        if (view.settings.userAgentString != ua) {
            view.settings.userAgentString = ua
        }
        bridgeHost.currentUserAgent = ua
    }

    private fun loadDoubanUrl(url: String) {
        val full = DoubanRouter.toFullDoubanUrl(url)
        setUa(mainWebView, desiredUaFor(full))
        mainWebView.loadUrl(full)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val sharedUrl = extractIntentUrl(intent) ?: return
        bottomNav.selectedItemId = R.id.nav_group
        showWebTab()
        loadDoubanUrl(sharedUrl)
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onDestroy() {
        mainWebView.destroy()
        optionsWebView.destroy()
        engineWebView.destroy()
        super.onDestroy()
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
        mainWebView = findViewById(R.id.web_main)
        optionsWebView = findViewById(R.id.web_options)
        engineWebView = WebView(this)
        swipeRefresh = findViewById(R.id.swipe_refresh)
        progressBar = findViewById(R.id.progress_bar)
        bottomNav = findViewById(R.id.bottom_nav)

        btnBack = findViewById(R.id.btn_back)
        tvTitle = findViewById(R.id.tv_title)
        btnBackGroup = findViewById(R.id.btn_back_group)
        btnSearch = findViewById(R.id.btn_search)
        btnUaMode = findViewById(R.id.btn_ua_mode)
        btnRefresh = findViewById(R.id.btn_refresh)
    }

    private fun setupBridge() {
        bridgeHost = BridgeHost(this) { hash ->
            bottomNav.selectedItemId = R.id.nav_ai
            showOptionsTab(hash)
        }
        bridgeHost.isResponsiveMode = isResponsiveMode
        bridgeHost.mainWebView = mainWebView
        bridgeHost.optionsWebView = optionsWebView
        bridgeHost.engineWebView = engineWebView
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
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(wv, true)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebViews() {
        // 1. Engine（隐藏后台）
        configureBaseSettings(engineWebView)
        engineWebView.addJavascriptInterface(JsBridgeEndpoint(bridgeHost, "engine"), "__DA_ANDROID__")
        engineWebView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }
        }

        // 2. Options（AI 设置 Tab）
        configureBaseSettings(optionsWebView)
        optionsWebView.addJavascriptInterface(JsBridgeEndpoint(bridgeHost, "options"), "__DA_ANDROID__")
        optionsWebView.webViewClient = object : WebViewClient() {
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
        optionsWebView.webChromeClient = createFileChooserChromeClient()

        // 3. Main（豆瓣完整桌面后端 + accounts 登录域自动切移动版 + 自适应排版）
        configureBaseSettings(mainWebView)
        mobileUserAgent = mainWebView.settings.userAgentString
        setUa(mainWebView, desktopUserAgent)
        mainWebView.addJavascriptInterface(JsBridgeEndpoint(bridgeHost, "main"), "__DA_ANDROID__")

        mainWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (!request.isForMainFrame) return false
                val url = request.url.toString()
                if (DoubanRouter.isBlockedAppRedirect(url)) {
                    return true
                }
                if (DoubanRouter.isDoubanFeedHome(url)) {
                    setUa(view, desktopUserAgent)
                    view.loadUrl(DoubanRouter.GROUP_HOME)
                    return true
                }
                val full = DoubanRouter.toFullDoubanUrl(url)
                if (full != url) {
                    setUa(view, desiredUaFor(full))
                    view.loadUrl(full)
                    return true
                }
                if (DoubanRouter.isDoubanHost(url)) {
                    val targetUa = desiredUaFor(url)
                    if (view.settings.userAgentString != targetUa) {
                        setUa(view, targetUa)
                        lastUaSwitchedUrl = url
                        view.loadUrl(url)
                        return true
                    }
                    return false
                }
                openExternal(url)
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                if (DoubanRouter.isDoubanFeedHome(url)) {
                    view.stopLoading()
                    setUa(view, desktopUserAgent)
                    view.loadUrl(DoubanRouter.GROUP_HOME)
                    return
                }
                val full = DoubanRouter.toFullDoubanUrl(url)
                if (full != url) {
                    view.stopLoading()
                    setUa(view, desiredUaFor(full))
                    view.loadUrl(full)
                    return
                }
                if (DoubanRouter.isDoubanHost(url)) {
                    val targetUa = desiredUaFor(url)
                    if (view.settings.userAgentString != targetUa && lastUaSwitchedUrl != url) {
                        lastUaSwitchedUrl = url
                        view.stopLoading()
                        setUa(view, targetUa)
                        view.loadUrl(url)
                        return
                    }
                }
                lastUaSwitchedUrl = ""
                updateTopBarForUrl(url, view.title)
            }

            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                swipeRefresh.isRefreshing = false
                CookieManager.getInstance().flush()
                updateTopBarForUrl(url, view.title)
                if (DoubanRouter.isDoubanHost(url) && contentAppJs.isNotEmpty()) {
                    view.evaluateJavascript(contentAppJs, null)
                }
            }
        }

        mainWebView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
                progressBar.progress = newProgress
            }

            override fun onReceivedTitle(view: WebView, title: String?) {
                super.onReceivedTitle(view, title)
                if (optionsWebView.visibility != View.VISIBLE) {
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

        swipeRefresh.setOnChildScrollUpCallback { _, _ -> mainWebView.scrollY > 0 }
        swipeRefresh.setColorSchemeColors(ContextCompat.getColor(this, R.color.douban_green))
        swipeRefresh.setOnRefreshListener { mainWebView.reload() }
    }

    private fun createFileChooserChromeClient(): WebChromeClient {
        return object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                return launchFileChooser(filePathCallback, fileChooserParams)
            }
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
            if (optionsWebView.visibility == View.VISIBLE) {
                bottomNav.selectedItemId = R.id.nav_group
            } else if (mainWebView.canGoBack()) {
                mainWebView.goBack()
            }
        }

        btnBackGroup.setOnClickListener {
            bottomNav.selectedItemId = R.id.nav_group
            showWebTab()
            loadDoubanUrl(DoubanRouter.GROUP_HOME)
        }

        btnSearch.setOnClickListener {
            showSearchDialog()
        }

        btnUaMode.setOnClickListener {
            isResponsiveMode = !isResponsiveMode
            uiPrefs.edit().putBoolean("responsive_mode", isResponsiveMode).apply()
            bridgeHost.isResponsiveMode = isResponsiveMode
            updateLayoutModeLabel()
            mainWebView.evaluateJavascript("window.__daSetResponsive?.($isResponsiveMode);", null)
            mainWebView.reload()
            Toast.makeText(
                this,
                if (isResponsiveMode) "已切回手机单栏自适应" else "已切到电脑原版排版（可双指缩放）",
                Toast.LENGTH_SHORT
            ).show()
        }

        btnRefresh.setOnClickListener {
            if (optionsWebView.visibility == View.VISIBLE) {
                optionsWebView.reload()
            } else {
                mainWebView.reload()
            }
        }

        bottomNav.setOnItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_group -> {
                    val wasOnOptions = optionsWebView.visibility == View.VISIBLE
                    showWebTab()
                    val cur = mainWebView.url ?: ""
                    if (!wasOnOptions && !cur.contains("/group")) {
                        loadDoubanUrl(DoubanRouter.GROUP_HOME)
                    } else if (wasOnOptions && cur.isBlank()) {
                        loadDoubanUrl(DoubanRouter.GROUP_HOME)
                    }
                    true
                }
                R.id.nav_doumail -> {
                    showWebTab()
                    loadDoubanUrl(DoubanRouter.DOUMAIL_HOME)
                    true
                }
                R.id.nav_account -> {
                    showWebTab()
                    loadDoubanUrl(DoubanRouter.ACCOUNT_URL)
                    true
                }
                R.id.nav_ai -> {
                    showOptionsTab("")
                    true
                }
                else -> false
            }
        }
    }

    private fun showWebTab() {
        optionsWebView.visibility = View.GONE
        swipeRefresh.visibility = View.VISIBLE
        btnSearch.visibility = View.VISIBLE
        btnUaMode.visibility = View.VISIBLE
        updateTopBarForUrl(mainWebView.url ?: "", mainWebView.title)
    }

    private fun showOptionsTab(hash: String) {
        swipeRefresh.visibility = View.GONE
        optionsWebView.visibility = View.VISIBLE
        btnSearch.visibility = View.GONE
        btnUaMode.visibility = View.GONE
        btnBackGroup.visibility = View.GONE
        btnBack.alpha = 1f
        tvTitle.text = getString(R.string.tab_ai)
        if (hash.isNotBlank()) {
            optionsWebView.evaluateJavascript("window.location.hash='#$hash';", null)
        }
    }

    private fun showSearchDialog() {
        val density = resources.displayMetrics.density
        val padH = (20 * density).toInt()
        val padV = (12 * density).toInt()

        val input = EditText(this).apply {
            hint = "输入小组名或讨论关键词"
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
                Toast.makeText(this, "请先输入关键词", Toast.LENGTH_SHORT).show()
                return
            }
            dialog.dismiss()
            showWebTab()
            loadDoubanUrl(DoubanRouter.groupSearchUrl(q, searchTopics))
        }

        val dialog = AlertDialog.Builder(this)
            .setTitle("搜索豆瓣小组")
            .setView(box)
            .setPositiveButton("搜小组", null)
            .setNeutralButton("搜帖子", null)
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
        btnUaMode.text = getString(if (isResponsiveMode) R.string.mode_responsive else R.string.mode_desktop)
    }

    private fun updateTopBarForUrl(url: String, pageTitle: String?) {
        if (optionsWebView.visibility == View.VISIBLE) return
        val cleanTitle = pageTitle
            ?.replace(Regex("""\s*\(豆瓣\)\s*$"""), "")
            ?.trim()
            ?.takeIf { it.isNotBlank() && !it.startsWith("http") }

        tvTitle.text = cleanTitle ?: when {
            url.contains("/doumail") -> getString(R.string.tab_doumail)
            url.contains("/accounts") || url.contains("/settings") -> getString(R.string.tab_account)
            else -> getString(R.string.tab_group)
        }

        val isTempPage = DoubanRouter.isDoubanHost(url) && !DoubanRouter.isCoreZone(url)
        btnBackGroup.visibility = if (isTempPage) View.VISIBLE else View.GONE
        btnBack.alpha = if (mainWebView.canGoBack()) 1f else 0.35f
    }

    private fun openExternal(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: Exception) {
            Toast.makeText(this, "无法打开链接", Toast.LENGTH_SHORT).show()
        }
    }

    private fun setupBackHandler() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (optionsWebView.visibility == View.VISIBLE) {
                    bottomNav.selectedItemId = R.id.nav_group
                    return
                }
                if (mainWebView.canGoBack()) {
                    mainWebView.goBack()
                    return
                }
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
