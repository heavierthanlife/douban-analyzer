package com.douban.aianalyzer

import android.net.Uri

/**
 * 路由与导航策略（纯逻辑）：
 *  - 全部走 www.douban.com（配合桌面 UA），彻底绕开 m.douban.com 吞回帖、私信 404、设置引流的问题
 *  - 底栏仅放：小组 / 私信 / 豆瓣设置 / AI 设置
 *  - 豆瓣首页推荐流（/、/explore、/home_guide）强制跳回小组首页
 *  - 帖子内点开别人贴的非小组链接时临时放行；/search 归入核心区
 *  - 拦截一切 douban:// 跳端 scheme 与下载页
 */
object DoubanRouter {

    const val GROUP_HOME = "https://www.douban.com/group/mine"
    /** 「我的」页基座：豆瓣提醒中心（/notice/ 会 302 到这里） */
    const val NOTICE_HOME = "https://www.douban.com/notification/"
    const val ACCOUNT_URL = "https://www.douban.com/accounts/"
    const val OPTIONS_URL = "https://appassets.androidplatform.net/web/options.html"
    const val ENGINE_URL = "https://appassets.androidplatform.net/web/app-engine.html"

    /** 把 m.douban.com 规范化为完整桌面版 www.douban.com，避免掉进无回帖/404 阉割页 */
    fun toFullDoubanUrl(url: String): String {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return url
        if (host != "m.douban.com") return url
        // m.douban.com/search/?query=xxx&type=group -> www.douban.com/group/search?cat=1019&q=xxx
        val path = (uri.path ?: "").lowercase()
        if (path == "/search" || path == "/search/") {
            val q = uri.getQueryParameter("query") ?: uri.getQueryParameter("q") ?: ""
            val type = uri.getQueryParameter("type") ?: ""
            if (q.isNotBlank()) {
                return groupSearchUrl(q, searchTopics = (type == "topic"))
            }
        }
        return uri.buildUpon().authority("www.douban.com").build().toString()
    }

    /** 构造小组/小组帖子搜索地址（www.douban.com/group/search 只搜小组相关，不混书影音） */
    fun groupSearchUrl(query: String, searchTopics: Boolean): String {
        val enc = Uri.encode(query.trim())
        val cat = if (searchTopics) "1013" else "1019"
        return "https://www.douban.com/group/search?cat=$cat&q=$enc"
    }

    /**
     * 把「豆瓣 App 专用链接」还原成普通网页地址。
     *
     * 覆盖 douban://、doubanapp/dispatch?uri=、dispatch?url= 这几种马甲。
     * 拆得出来就返回可打开的 https 地址，拆不出来返回 null。
     */
    fun resolveAppUrl(raw: String): String? {
        val href = raw.trim()
        if (href.isEmpty()) return null

        fun toWww(path: String): String {
            val p = if (path.startsWith("/")) path else "/$path"
            return when {
                p.startsWith("/book") -> "https://book.douban.com$p"
                p.startsWith("/music") -> "https://music.douban.com$p"
                p.startsWith("/movie") || p.startsWith("/tv") || p.startsWith("/game") ->
                    "https://movie.douban.com$p"
                else -> "https://www.douban.com$p"
            }
        }

        if (href.startsWith("douban://", ignoreCase = true)) {
            var rest = href.substring("douban://".length).trimStart('/')
            rest = rest.replace(Regex("^(?:www\\.)?douban\\.com/", RegexOption.IGNORE_CASE), "")
            if (rest.isEmpty()) return null
            if (rest.startsWith("http://", true) || rest.startsWith("https://", true)) return rest
            return toWww(rest)
        }

        if (href.contains("/doubanapp/", ignoreCase = true)) {
            val uri = Uri.parse(href)
            val first = uri.getQueryParameter("uri") ?: uri.getQueryParameter("url") ?: uri.getQueryParameter("target")
            if (first.isNullOrBlank()) return null
            val decoded = try {
                java.net.URLDecoder.decode(first, "UTF-8")
            } catch (_: Exception) {
                first
            }
            return when {
                decoded.startsWith("http://", true) || decoded.startsWith("https://", true) -> decoded
                decoded.startsWith("/") -> toWww(decoded)
                else -> null
            }
        }

        return null
    }

    /**
     * 拆豆瓣自己的「外链跳板」。
     *
     * 帖子正文里的站外链接常被豆瓣包成 `https://www.douban.com/link2/?url=<编码后的地址>`，
     * 点下去先跳到豆瓣的中转页、再 302 到目标站 —— 服务端 302 不经过 shouldOverrideUrlLoading，
     * 于是第三方页面就在 App 内打开了（用户看到的「外链还是老样子」就是这个）。
     * 这里把真实目标拆出来，交给上层按「第三方链接」处理。
     */
    fun unwrapExternalUrl(url: String): String? {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return null
        if (!isDoubanHost(url)) return null
        val path = (uri.path ?: "").lowercase()
        val looksLikeRedirector =
            path.startsWith("/link2") || path.startsWith("/link/") || path.startsWith("/j/url") ||
                path.startsWith("/redirect") || host == "link.douban.com"
        if (!looksLikeRedirector) return null
        val raw = uri.getQueryParameter("url")
            ?: uri.getQueryParameter("target")
            ?: uri.getQueryParameter("to")
            ?: return null
        val decoded = try {
            java.net.URLDecoder.decode(raw, "UTF-8")
        } catch (_: Exception) {
            raw
        }
        val target = decoded.trim()
        if (!target.startsWith("http://", true) && !target.startsWith("https://", true)) return null
        if (isDoubanHost(target)) return null
        return target
    }

    /** 屏蔽下载官方 App 或跳端 scheme */
    fun isBlockedAppRedirect(url: String): Boolean {
        val lower = url.lowercase()
        if (lower.startsWith("douban://") || lower.startsWith("intent://")) return true
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: ""
        val path = uri.path?.lowercase() ?: ""
        if (host.endsWith("douban.com") && (path.startsWith("/doubanapp") || path.startsWith("/to_app"))) {
            return true
        }
        return false
    }

    /** 是否属于豆瓣推荐首页（需要自动重定位回小组） */
    fun isDoubanFeedHome(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return false
        val path = (uri.path ?: "/").lowercase()
        if (host == "www.douban.com" || host == "m.douban.com") {
            return path == "/" || path == "" || path == "/explore" || path == "/explore/" || path == "/home_guide" || path == "/home_guide/"
        }
        return false
    }

    /** 判断当前 URL 是否落在“核心保留区”（小组 / 搜索 / 私信 / 账号与设置 / 登录） */
    fun isCoreZone(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return false
        val path = (uri.path ?: "/").lowercase()
        if (host == "accounts.douban.com") return true
        if (host != "www.douban.com" && host != "m.douban.com") return false
        return path.startsWith("/group") ||
            path.startsWith("/notification") ||
            path.startsWith("/reply_notify") ||
            path.startsWith("/search") ||
            path.startsWith("/doumail") ||
            path.startsWith("/accounts") ||
            path.startsWith("/settings") ||
            path.startsWith("/login") ||
            path.startsWith("/misc/sorry")
    }

    /**
     * 判断当前 URL 是否为豆瓣认证相关页面（登录 / 注册 / 找回密码）。
     * 用于避免在认证页叠加小组骨架屏，以及在离开登录页时及时把新 Cookie 刷盘。
     */
    fun isLoginPage(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return false
        if (host != "accounts.douban.com") return false
        val path = (uri.path ?: "").lowercase()
        return path.startsWith("/passport/login") ||
            path.startsWith("/accounts/login") ||
            path.startsWith("/passport/register") ||
            path.startsWith("/accounts/register") ||
            path.startsWith("/passport/get_password")
    }

    /**
     * 哪些认证页需要切 Mobile UA：
     * - 登录页（/passport/login、/accounts/login）改走桌面 UA，才能同时获得豆瓣桌面 SPA
     *   自带的「短信验证码 / 密码登录 / 扫码登录」三种入口，由 login-shell.ts 做移动端卡片包裹美化；
     * - 注册与找回密码页继续走 Mobile UA，保持官方竖屏排版；
     * - accounts.douban.com/passport/setting 等账号设置页继续用桌面 UA。
     */
    fun needsMobileUa(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return false
        if (host != "accounts.douban.com") return false
        val path = (uri.path ?: "").lowercase()
        return path.startsWith("/passport/register") ||
            path.startsWith("/accounts/register") ||
            path.startsWith("/passport/get_password")
    }

    fun isTopicUrl(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return false
        if (host != "www.douban.com" && host != "m.douban.com") return false
        val path = (uri.path ?: "").lowercase()
        return Regex("""^/group/topic/\d+""").containsMatchIn(path)
    }

    fun isDoubanHost(url: String): Boolean {
        val host = Uri.parse(url).host?.lowercase() ?: return false
        return host == "douban.com" || host.endsWith(".douban.com")
    }

    fun isDoubanCdnHost(url: String): Boolean {
        val host = Uri.parse(url).host?.lowercase() ?: return false
        return host == "doubanio.com" || host.endsWith(".doubanio.com")
    }

    /** 豆瓣图床原图/大图直链（原网页模式下点「查看原图」不应按站外第三方外链拦截） */
    fun isDoubanCdnImage(url: String): Boolean {
        if (!isDoubanCdnHost(url)) return false
        val path = Uri.parse(url).path?.lowercase() ?: return false
        return path.contains("/view/") ||
            path.contains("/icon/") ||
            path.endsWith(".jpg") ||
            path.endsWith(".jpeg") ||
            path.endsWith(".png") ||
            path.endsWith(".webp") ||
            path.endsWith(".gif")
    }

    /** 从系统分享文本中提取豆瓣帖子或小组链接 */
    fun extractSharedDoubanUrl(text: String?): String? {
        if (text.isNullOrBlank()) return null
        val regex = Regex("""https?://(?:www\.|m\.)?douban\.com/(?:group/[^\s"'<>]+|doumail/[^\s"'<>]+)""")
        val raw = regex.find(text)?.value ?: return null
        return toFullDoubanUrl(raw)
    }
}
