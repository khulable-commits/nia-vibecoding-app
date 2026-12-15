// Samsung One UI의 배터리 최적화 예외 안내 화면을 여는 도우미입니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings

object BatteryOptimizationHelper {
    fun request(context: Context) { val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${context.packageName}")); runCatching { context.startActivity(intent) } }
}
