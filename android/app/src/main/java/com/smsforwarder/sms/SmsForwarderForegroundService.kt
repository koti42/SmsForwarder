package com.smsforwarder.sms

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.smsforwarder.MainActivity

class SmsForwarderForegroundService : Service() {

    companion object {
        private const val CHANNEL_ID = "SmsForwarderChannel"
        private const val NOTIFICATION_ID = 1
        const val ACTION_START = "com.smsforwarder.START_SERVICE"
        const val ACTION_STOP = "com.smsforwarder.STOP_SERVICE"

        fun startService(context: Context) {
            try {
                val intent = Intent(context, SmsForwarderForegroundService::class.java).apply {
                    action = ACTION_START
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (e: Exception) {
                android.util.Log.e("SmsForwarder", "Service başlatma hatası", e)
            }
        }

        fun stopService(context: Context) {
            val intent = Intent(context, SmsForwarderForegroundService::class.java).apply {
                action = ACTION_STOP
            }
            context.stopService(intent)
        }
    }

    override fun onCreate() {
        super.onCreate()
        try {
            createNotificationChannel()
        } catch (e: Exception) {
            android.util.Log.e("SmsForwarder", "Notification channel oluşturulamadı", e)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            when (intent?.action) {
                ACTION_START -> {
                    try {
                        val notification = createNotification()
                        startForeground(NOTIFICATION_ID, notification)
                    } catch (e: Exception) {
                        android.util.Log.e("SmsForwarder", "Foreground service başlatılamadı", e)
                        stopSelf()
                    }
                }
                ACTION_STOP -> {
                    try {
                        stopForeground(true)
                        stopSelf()
                    } catch (e: Exception) {
                        android.util.Log.e("SmsForwarder", "Foreground service durdurulamadı", e)
                    }
                }
            }
        } catch (e: Exception) {
            android.util.Log.e("SmsForwarder", "onStartCommand hatası", e)
        }
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "SMS Yönlendirme Servisi",
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "SMS yönlendirme servisi arka planda çalışıyor"
                    setShowBadge(false)
                }
                val notificationManager = getSystemService(NotificationManager::class.java)
                notificationManager?.createNotificationChannel(channel)
            }
        } catch (e: Exception) {
            android.util.Log.e("SmsForwarder", "Notification channel oluşturma hatası", e)
        }
    }

    private fun createNotification(): Notification {
        try {
            val intent = Intent(this, MainActivity::class.java)
            val pendingIntent = PendingIntent.getActivity(
                this,
                0,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            return NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("SMS Yönlendirme Aktif")
                .setContentText("SMS'ler otomatik olarak yönlendiriliyor")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build()
        } catch (e: Exception) {
            android.util.Log.e("SmsForwarder", "Notification oluşturma hatası", e)
            return NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("SMS Yönlendirme")
                .setContentText("Servis çalışıyor")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build()
        }
    }
}

