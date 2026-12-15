// 삼성 One UI의 배터리 최적화 목록 화면을 여는 도우미입니다.
// ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS는 Play 심사에서 문제될 수 있어(모두의AI 리뷰),
// 예외를 직접 요청하지 않고 사용자가 직접 고를 수 있는 설정 화면만 엽니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import android.provider.Settings

object BatteryOptimizationHelper {
    fun request(context: Context) {
        val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { context.startActivity(intent) }
    }
}
