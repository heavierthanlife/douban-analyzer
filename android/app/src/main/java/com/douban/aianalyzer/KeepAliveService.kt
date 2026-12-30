package com.douban.aianalyzer

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.SystemClock
import androidx.core.app.NotificationCompat

/**
 * 分析长楼或批量分析时启动前台通知，避免切出去回微信时被系统杀掉网络请求。
 */
class KeepAliveService : Service() {

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val text = pendingText.ifBlank { intent?.getStringExtra(EXTRA_TEXT) ?: "正在分析豆瓣帖子…" }
        ensureChannel()
        val notification = buildNotification(text)
        // Android O+ 强制要求 startForegroundService 后在 onStartCommand 中先调用 startForeground，
        // 即使任务在异步启动间隙已结束，也必须先履行契约再立刻自停，避免 ForegroundServiceDidNotStartInTimeException。
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
        pendingStart = false
        pendingSince = 0L
        if (!desiredActive) {
            runningInstance = null
            lastNotificationText = ""
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf(startId)
            return START_NOT_STICKY
        }
        runningInstance = this
        lastNotificationText = text
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        if (runningInstance === this) {
            runningInstance = null
            lastNotificationText = ""
        }
        if (!desiredActive) {
            pendingStart = false
        }
        super.onDestroy()
    }

    /**
     * Android 14（shortService）/ Android 15+（dataSync 6 小时上限）前台服务超时回调。
     * 系统只给几秒宽限，必须尽快 stopSelf，否则进程会被 RemoteServiceException 杀掉。
     */
    override fun onTimeout(startId: Int) {
        handleSystemTimeout()
    }

    override fun onTimeout(startId: Int, fgsType: Int) {
        handleSystemTimeout()
    }

    private fun handleSystemTimeout() {
        desiredActive = false
        pendingStart = false
        pendingSince = 0L
        pendingText = ""
        runningInstance = null
        lastNotificationText = ""
        try {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } catch (_: Exception) {
        }
        stopSelf()
    }

    /** 用户从最近任务划掉 App：引擎 WebView 已销毁，保活服务不能继续挂假通知 */
    override fun onTaskRemoved(rootIntent: Intent?) {
        desiredActive = false
        pendingStart = false
        pendingText = ""
        runningInstance = null
        lastNotificationText = ""
        try {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } catch (_: Exception) {
        }
        stopSelf()
        super.onTaskRemoved(rootIntent)
    }

    private fun updateNotificationInPlace(text: String) {
        if (text == lastNotificationText) return
        lastNotificationText = text
        ensureChannel()
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(NOTIFICATION_ID, buildNotification(text))
    }

    private fun buildNotification(text: String): Notification {
        val launchIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pi = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_nav_group)
            .setContentTitle(getString(R.string.app_name))
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(pi)
            .build()
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (nm.getNotificationChannel(CHANNEL_ID) != null) return
        val ch = NotificationChannel(
            CHANNEL_ID,
            "AI 分析任务保活",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "后台运行长帖分析时保持网络连接不断开"
        }
        nm.createNotificationChannel(ch)
    }

    companion object {
        private const val CHANNEL_ID = "da_keepalive"
        private const val NOTIFICATION_ID = 3801
        private const val EXTRA_TEXT = "text"

        @Volatile
        private var runningInstance: KeepAliveService? = null

        @Volatile
        private var desiredActive: Boolean = false

        @Volatile
        private var pendingStart: Boolean = false

        @Volatile
        private var pendingSince: Long = 0L

        @Volatile
        private var pendingText: String = ""

        @Volatile
        private var lastNotificationText: String = ""

        fun update(context: Context, active: Boolean, text: String) {
            if (active) {
                desiredActive = true
                pendingText = text
                val live = runningInstance
                if (live != null) {
                    // 服务已处于前台运行态：直接原地刷新通知文案，不再重复发起 startForegroundService IPC
                    pendingStart = false
                    live.updateNotificationInPlace(text)
                    return
                }
                val now = SystemClock.elapsedRealtime()
                if (pendingStart && now - pendingSince < 3000L) {
                    // 已发起异步启动，等待 onStartCommand 读取最新 pendingText，避免重复 IPC
                    return
                }
                pendingStart = true
                pendingSince = now
                val intent = Intent(context, KeepAliveService::class.java).putExtra(EXTRA_TEXT, text)
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        context.startForegroundService(intent)
                    } else {
                        context.startService(intent)
                    }
                } catch (_: Exception) {
                    // Android 12+ 后台启动 FGS 受限时会抛异常：必须复位状态，否则之后所有保活请求都被静默丢弃
                    pendingStart = false
                    pendingSince = 0L
                    desiredActive = false
                    pendingText = ""
                }
            } else {
                desiredActive = false
                pendingText = ""
                if (runningInstance != null) {
                    runningInstance = null
                    pendingStart = false
                    pendingSince = 0L
                    lastNotificationText = ""
                    context.stopService(Intent(context, KeepAliveService::class.java))
                }
                // 若 pendingStart == true（异步启动尚未进入 onStartCommand），留给 onStartCommand
                // 在履行 startForeground 后立刻 stopSelf，避免残留僵尸通知或超时崩溃。
            }
        }
    }
}
