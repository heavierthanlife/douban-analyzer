package com.douban.aianalyzer

import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

/**
 * Activity 销毁释放后的兜底：release() 可重复调用，之后桥上的公开入口不再抛异常
 * （尤其不能再从 ioExecutor.execute 抛 RejectedExecutionException）。
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class BridgeHostReleaseTest {
    @Test
    fun `release is idempotent and later bridge work is a safe no-op`() {
        val host = BridgeHost(
            RuntimeEnvironment.getApplication(),
            onOpenOptions = {},
            onDarkModeChanged = {},
            onNativeUiChanged = {},
            onDomReady = {},
            onContentReady = {},
            onOpenInApp = {},
            onOpenExternal = {},
            onThemeChanged = {}
        )

        host.release()
        host.release()

        host.saveDownload("a.json", "application/json", "e30=")
        host.downloadImage("main", "req-1", "https://img1.doubanio.com/view/photo/x.jpg")
        host.httpStart("main", "req-2", "https://www.douban.com/", "GET", "{}", "", false)
        host.httpStart("engine", "req-3", "https://api.example.com/v1", "POST", "{}", "{}", false)
        host.downloadFromWebView("https://img1.doubanio.com/view/photo/x.jpg", null, null, "image/jpeg")
        host.setKeepAlive(true, "x")

        assertNull(host.mainWebView)
        assertNull(host.engineWebView)
    }
}
