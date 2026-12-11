package com.douban.aianalyzer

import android.net.Uri

/**
 * 路由与导航策略（纯逻辑）：
 *  - 底栏仅放：小组 / 私信 / 豆瓣设置 / AI 设置
 *  - 豆瓣首页推荐流（/、/explore、/home_guide）强制跳回小组首页
 *  - 小组讨论、豆邮、账号设置、登录验证均属核心区；在帖子里主动点别人贴的电影/主页链接时临时放行
 *  - 拦截一切 douban:// 跳端 scheme 与下载页
 */
object DoubanRouter {

    const val GROUP_HOME_MOBILE = "https://m.douban.com/group/"
    const val GROUP_HOME_DESKTOP = "https://www.douban.com/group/"
    const val DOUMAIL_MOBILE = "https://m.douban.com/doumail/"
    const val DOUMAIL_DESKTOP = "https://www.douban.com/doumail/"
    const val ACCOUNT_URL = "https://www.douban.com/accounts/"
    const val OPTIONS_URL = "https://appassets.androidplatform.net/web/options.html"
    const val ENGINE_URL = "https://appassets.androidplatform.net/web/app-engine.html"

    fun groupHome(desktopMode: Boolean): String =
        if (desktopMode) GROUP_HOME_DESKTOP else GROUP_HOME_MOBILE

    fun doumailHome(desktopMode: Boolean): String =
        if (desktopMode) DOUMAIL_DESKTOP else DOUMAIL_MOBILE

    /** 触屏版 <-> 桌面版互转，尽量保住当前所在的帖子/小组路径和查询参数 */
    fun toggleHostForMode(url: String, toDesktop: Boolean): String {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return groupHome(toDesktop)
        val nextHost = when {
            toDesktop && host == "m.douban.com" -> "www.douban.com"
            !toDesktop && host == "www.douban.com" -> "m.douban.com"
            else -> host
        }
        return uri.buildUpon().authority(nextHost).build().toString()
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

    /**
     * 构造小组/小组帖子搜索地址，避开混入书影音的全站综合搜索。
     * - 搜小组：触屏版用 m.douban.com/search/?type=group，桌面版用 cat=1019
     * - 搜帖子：cat=1013 精确限制在小组话题，不混电影/读书
     */
    fun groupSearchUrl(query: String, searchTopics: Boolean, desktopMode: Boolean): String {
        val enc = Uri.encode(query.trim())
        if (searchTopics) {
            return "https://www.douban.com/group/search?cat=1013&q=$enc"
        }
        return if (desktopMode) {
            "https://www.douban.com/group/search?cat=1019&q=$enc"
        } else {
            "https://m.douban.com/search/?type=group&query=$enc"
        }
    }

    /** 判断当前 URL 是否落在“核心保留区”（小组 / 搜索 / 私信 / 账号与设置 / 登录） */
    fun isCoreZone(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host?.lowercase() ?: return false
        val path = (uri.path ?: "/").lowercase()
        if (host == "accounts.douban.com") return true
        if (host != "www.douban.com" && host != "m.douban.com") return false
        return path.startsWith("/group") ||
            path.startsWith("/search") ||
            path.startsWith("/doumail") ||
            path.startsWith("/accounts") ||
            path.startsWith("/settings") ||
            path.startsWith("/login") ||
            path.startsWith("/misc/sorry")
    }

    fun isDoubanHost(url: String): Boolean {
        val host = Uri.parse(url).host?.lowercase() ?: return false
        return host == "douban.com" || host.endsWith(".douban.com")
    }

    /** 从系统分享文本中提取豆瓣帖子或小组链接 */
    fun extractSharedDoubanUrl(text: String?): String? {
        if (text.isNullOrBlank()) return null
        val regex = Regex("""https?://(?:www\.|m\.)?douban\.com/(?:group/[^\s"'<>]+|doumail/[^\s"'<>]+)""")
        return regex.find(text)?.value
    }
}
