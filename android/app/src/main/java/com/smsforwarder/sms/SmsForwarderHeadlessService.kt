package com.smsforwarder.sms

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

class SmsForwarderHeadlessService : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
    val extras = intent?.extras ?: return null
    val data = Arguments.fromBundle(extras)
    return HeadlessJsTaskConfig(
      "SMS_FORWARDER_TASK",
      data,
      0,
      true,
    )
  }
}

