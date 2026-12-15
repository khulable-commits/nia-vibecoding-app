// 허용된 앱만 처리하고 저장 직후 홈 위젯까지 갱신하는 알림 서비스입니다.
package com.herdr.aihub

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class NotificationListener : NotificationListenerService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val allowed = setOf("ai.pickle.app", "com.muse.ai", "com.anthropic.claude", "com.google.android.apps.bard")

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName !in allowed) return
        val text = listOfNotNull(
            sbn.notification.extras.getCharSequence("android.title"),
            sbn.notification.extras.getCharSequence("android.text"),
        ).joinToString(" ").take(180)
        val type = when {
            text.contains("승인") || text.contains("입력") -> "blocked"
            text.contains("완료") || text.contains("도착") -> "done"
            text.contains("진행") || text.contains("처리") || text.contains("%") -> "working"
            else -> "unknown"
        }
        val now = System.currentTimeMillis()
        scope.launch {
            val app = application as HubApplication
            app.database.events().insert(AppEventEntity(
                packageName = sbn.packageName,
                eventType = type,
                detectedAt = now,
                evidence = text.ifBlank { "알림 내용이 없어 상태를 확인할 수 없어요" },
                dedupeKey = "${sbn.packageName}:$type:${now / 60000}",
            ))
            HubWidget.refresh(applicationContext)
        }
    }
}
