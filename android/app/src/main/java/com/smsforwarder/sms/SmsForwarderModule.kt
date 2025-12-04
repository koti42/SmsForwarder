package com.smsforwarder.sms

import android.Manifest
import android.content.ContentResolver
import android.content.pm.PackageManager
import android.database.Cursor
import android.net.Uri
import android.provider.Telephony
import android.telephony.SmsManager
import androidx.core.app.ActivityCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

class SmsForwarderModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

  companion object {
    const val EVENT_NAME = "SMS_RECEIVED"
    private const val ERROR_PERMISSION = "PERMISSION_ERROR"
    private const val ERROR_GENERIC = "SMS_ERROR"
    var sharedModule: SmsForwarderModule? = null

    fun emitToJs(sender: String, body: String, timestamp: Long) {
      sharedModule?.emitIncomingSms(sender, body, timestamp)
    }
  }

  init {
    sharedModule = this
  }

  override fun getName(): String = "SmsForwarder"

  private fun emitIncomingSms(sender: String, body: String, timestamp: Long) {
    try {
      if (!reactContext.hasActiveCatalystInstance()) {
        android.util.Log.w("SmsForwarder", "ReactContext aktif değil, event gönderilemiyor")
        return
      }

      val params = com.facebook.react.bridge.Arguments.createMap().apply {
        putString("sender", sender ?: "")
        putString("body", body ?: "")
        putDouble("timestamp", timestamp.toDouble())
      }

      val eventEmitter = reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      if (eventEmitter != null) {
        eventEmitter.emit(EVENT_NAME, params)
      } else {
        android.util.Log.e("SmsForwarder", "Event emitter null")
      }
    } catch (e: Exception) {
      android.util.Log.e("SmsForwarder", "Event emit hatası", e)
    }
  }

  @ReactMethod
  fun sendSms(phoneNumber: String, message: String, promise: Promise) {
    val hasPermission = ActivityCompat.checkSelfPermission(reactContext, Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED
    if (!hasPermission) {
      promise.reject(ERROR_PERMISSION, "SEND_SMS izni verilmedi.")
      return
    }

    try {
      val smsManager = reactContext.getSystemService(SmsManager::class.java)
      smsManager.sendTextMessage(phoneNumber, null, message, null, null)
      promise.resolve(null)
    } catch (error: Exception) {
      promise.reject(ERROR_GENERIC, error)
    }
  }

  @ReactMethod
  fun startForegroundService(promise: Promise) {
    try {
      android.util.Log.d("SmsForwarder", "Foreground service başlatılıyor...")
      SmsForwarderForegroundService.startService(reactContext)
      android.util.Log.d("SmsForwarder", "Foreground service başlatıldı")
      promise.resolve(null)
    } catch (error: Exception) {
      android.util.Log.e("SmsForwarder", "Foreground service başlatma hatası", error)
      promise.reject(ERROR_GENERIC, error.message ?: "Foreground service başlatılamadı")
    }
  }

  @ReactMethod
  fun stopForegroundService(promise: Promise) {
    try {
      SmsForwarderForegroundService.stopService(reactContext)
      promise.resolve(null)
    } catch (error: Exception) {
      promise.reject(ERROR_GENERIC, error.message ?: "Foreground service durdurulamadı")
    }
  }

  @ReactMethod
  fun getAllSms(promise: Promise) {
    val hasPermission = ActivityCompat.checkSelfPermission(reactContext, Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED
    if (!hasPermission) {
      promise.reject(ERROR_PERMISSION, "READ_SMS izni verilmedi.")
      return
    }

    try {
      val resolver: ContentResolver = reactContext.contentResolver
      val cursor: Cursor? = resolver.query(
        Uri.parse("content://sms/inbox"),
        arrayOf("_id", "address", "body", "date"),
        null,
        null,
        "date DESC LIMIT 100"
      )

      val smsList: WritableArray = Arguments.createArray()
      cursor?.use {
        val idIndex = it.getColumnIndex("_id")
        val addressIndex = it.getColumnIndex("address")
        val bodyIndex = it.getColumnIndex("body")
        val dateIndex = it.getColumnIndex("date")

        while (it.moveToNext()) {
          val sms: WritableMap = Arguments.createMap()
          sms.putInt("id", it.getInt(idIndex))
          sms.putString("sender", it.getString(addressIndex) ?: "")
          sms.putString("body", it.getString(bodyIndex) ?: "")
          sms.putDouble("timestamp", it.getLong(dateIndex).toDouble())
          smsList.pushMap(sms)
        }
      }
      cursor?.close()
      promise.resolve(smsList)
    } catch (error: Exception) {
      promise.reject(ERROR_GENERIC, error.message ?: "SMS okuma hatası")
    }
  }
}

