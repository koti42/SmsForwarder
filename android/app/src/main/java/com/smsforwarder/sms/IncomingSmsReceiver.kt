package com.smsforwarder.sms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.provider.Telephony
import com.facebook.react.HeadlessJsTaskService

class IncomingSmsReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    try {
      if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) {
        return
      }

      val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
      if (messages.isEmpty()) {
        return
      }

      val sender = messages[0].displayOriginatingAddress ?: "Bilinmeyen"
      val timestamp = messages[0].timestampMillis
      val body = messages.joinToString(separator = "") { it.displayMessageBody }

      try {
        SmsForwarderModule.emitToJs(sender, body, timestamp)
      } catch (e: Exception) {
        android.util.Log.e("SmsForwarder", "JS event emit hatası", e)
      }

      val bundle = Bundle().apply {
        putString("sender", sender)
        putString("body", body)
        putLong("timestamp", timestamp)
      }

      val appContext = context.applicationContext
      try {
        val serviceIntent = Intent(appContext, SmsForwarderHeadlessService::class.java).apply {
          replaceExtras(bundle)
        }
        appContext.startService(serviceIntent)
        HeadlessJsTaskService.acquireWakeLockNow(appContext)
      } catch (e: Exception) {
        android.util.Log.e("SmsForwarder", "Headless service başlatma hatası", e)
      }
    } catch (e: Exception) {
      android.util.Log.e("SmsForwarder", "SMS receiver hatası", e)
    }
  }
}

