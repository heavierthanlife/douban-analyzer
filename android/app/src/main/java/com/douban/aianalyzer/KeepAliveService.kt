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
import androidx.core.app.NotificationCompat

/**
 * 分析长楼或批量分析时启动前台通知，避免切出去回微信时被系统杀掉网络请求。
 */
class KeepAliveService : Service() {

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        runningInstance = this
        val text = intent?.getStringExtra(EXTRA_TEXT) ?: "正在分析豆瓣帖子…"
        lastNotificationText = text
        ensureChannel()
        val notification = buildNotification(text)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        if (runningInstance === this) {
            runningInstance = null
            lastNotificationText = ""
        }
        super.onDestroy()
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
        private var lastNotificationText: String = ""

        fun update(context: Context, active: Boolean, text: String) {
            if (active) {
                val live = runningInstance
                if (live != null) {
                    // 服务已处于前台运行态：直接原地刷新通知文案，不再重复发起 startForegroundService IPC
                    live.updateNotificationInPlace(text)
                    return
                }
                val intent = Intent(context, KeepAliveService::class.java).putExtra(EXTRA_TEXT, text)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } else if (runningInstance != null) {
                runningInstance = null
                lastNotificationText = ""
                context.stopService(Intent(context, KeepAliveService::class.java))
            }
        }
    }
}
