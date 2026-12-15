// 허용된 앱만 처리하고 저장 직후 홈 위젯을 갱신하는 알림 서비스입니다.
package com.herdr.aihub

import android.app.Notification
import android.content.ComponentName
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

class NotificationListener : NotificationListenerService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val mainHandler = Handler(Looper.getMainLooper())

    override fun onListenerConnected() {
        super.onListenerConnected()
        // 재바인딩 대기 콜백이 남아 있으면 지우고, 권한을 막 켠 직후에도 위젯을 한 번 맞춥니다.
        mainHandler.removeCallbacksAndMessages(null)
        scope.launch { HubWidget.refresh(applicationContext) }
    }

    /**
     * 삼성 One UI의 절전·메모리 회수로 리스너가 끊기면 스스로 다시 바인딩을 요청합니다.
     * Foreground Service 없이 복구하는 표준 방법입니다(모두의AI 리뷰 반영).
     */
    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        mainHandler.removeCallbacksAndMessages(null)
        mainHandler.postDelayed({ requestRebindSafely() }, REBIND_DELAY_MS)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        // 화이트리스트 밖 앱은 원문을 읽지 않고 즉시 버립니다.
        if (sbn.packageName !in HubApps.packages) return
        if (sbn.isOngoing) return

        val notification = sbn.notification ?: return
        // 그룹 요약 알림은 개별 알림과 중복되므로 건너뜁니다.
        if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return

        val extras = notification.extras ?: return
        val rawEvidence = NotificationClassifier.evidence(
            extras.getCharSequence(Notification.EXTRA_TITLE),
            extras.getCharSequence(Notification.EXTRA_TEXT) ?: extras.getCharSequence(Notification.EXTRA_BIG_TEXT),
        )
        // 원문을 저장하지 않는다는 원칙을 지키도록 개인정보 패턴을 가린 뒤 저장합니다.
        val evidence = NotificationPrivacyFilter.minimize(rawEvidence)
        val type = NotificationClassifier.classify(evidence)
        val now = System.currentTimeMillis()

        // 같은 앱·같은 종류·같은 문구가 짧은 시간에 반복되면 한 건으로 합칩니다.
        val dedupeKey = buildString {
            append(sbn.packageName).append(':')
            append(type.key).append(':')
            append(now / DEDUPE_WINDOW_MS).append(':')
            append(evidence.hashCode())
        }

        scope.launch {
            val database = (application as HubApplication).database
            database.events().insert(
                AppEventEntity(
                    packageName = sbn.packageName,
                    eventType = type.key,
                    detectedAt = now,
                    evidence = evidence,
                    dedupeKey = dedupeKey,
                ),
            )
            // 최소 보관 원칙: 일정 기간이 지난 근거 문구는 지웁니다.
            database.events().pruneBefore(now - RETENTION_MS)
            // 알림이 몰릴 때 매번 위젯을 다시 그리지 않도록 20초 단위로 합쳐 갱신합니다.
            WidgetRefreshScheduler.requestDebouncedRefresh(applicationContext)
        }
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        scope.cancel()
        super.onDestroy()
    }

    private fun requestRebindSafely() {
        runCatching {
            requestRebind(ComponentName(applicationContext, NotificationListener::class.java))
        }
    }

    private companion object {
        const val DEDUPE_WINDOW_MS = 60_000L
        const val RETENTION_MS = 7L * 24L * 60L * 60L * 1000L
        const val REBIND_DELAY_MS = 5_000L
    }
}
