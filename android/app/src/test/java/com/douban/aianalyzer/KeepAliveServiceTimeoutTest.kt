package com.douban.aianalyzer

import android.content.pm.ServiceInfo
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/**
 * Android 14/15 前台服务超时：onTimeout 两个重载都必须立即 stopSelf，避免
 * RemoteServiceException。
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class KeepAliveServiceTimeoutTest {
    @Test
    fun `dataSync timeout stops the service immediately`() {
        val controller = Robolectric.buildService(KeepAliveService::class.java).create()
        val service = controller.get()

        service.onTimeout(1, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)

        assertTrue(shadowOf(service).isStoppedBySelf)
    }

    @Test
    fun `single-arg timeout also stops the service`() {
        val controller = Robolectric.buildService(KeepAliveService::class.java).create()
        val service = controller.get()

        service.onTimeout(1)

        assertTrue(shadowOf(service).isStoppedBySelf)
    }
}
