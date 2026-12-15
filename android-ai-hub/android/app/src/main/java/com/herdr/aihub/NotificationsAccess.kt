// 알림 접근·사용 기록 권한의 실제 상태를 확인하고 시스템 설정 화면을 엽니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat

object NotificationsAccess {
    /** 알림 접근(NotificationListenerService)이 이 앱에 허용되어 있는지 확인합니다. */
    fun isListenerEnabled(context: Context): Boolean =
        NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)

    /** 알림 접근 설정 화면을 엽니다(사용자가 직접 켜야 합니다). */
    fun openListenerSettings(context: Context) {
        startSettings(context, Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
    }

    /** 사용 기록 접근 설정 화면을 엽니다(선택 권한). */
    fun openUsageAccessSettings(context: Context) {
        startSettings(context, Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
    }

    private fun startSettings(context: Context, intent: Intent) {
        runCatching { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
}
