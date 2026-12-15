// 알림 문구와 갱신 시각에서 작업 상태와 신뢰도를 추론합니다.
package com.herdr.aihub

/** 알림에서 정규화한 이벤트 종류입니다. DB에는 [key] 문자열로 저장합니다. */
enum class HubEventType(val key: String) {
    BLOCKED("blocked"),
    DONE("done"),
    WORKING("working"),
    UNKNOWN("unknown"),
    ;

    companion object {
        fun fromKey(key: String): HubEventType = entries.firstOrNull { it.key == key } ?: UNKNOWN
    }
}

enum class HubStatus { BLOCKED, DONE, WORKING, UNKNOWN }

/**
 * 승인 대기(BLOCKED) 안에서 성격을 나누는 보조 정보입니다(모두의AI 2차 답변 반영).
 * - [ACTION_REQUIRED]: 승인·입력·확인처럼 사용자가 직접 조치해야 하는 상태
 * - [ERROR]: 실패·오류·차단처럼 작업이 막힌 상태
 */
enum class BlockedReason { ACTION_REQUIRED, ERROR, NONE }

enum class Confidence { HIGH, MEDIUM, LOW, UNCONFIRMED }

data class InferredStatus(val status: HubStatus, val confidence: Confidence)

val HubStatus.label: String
    get() = when (this) {
        HubStatus.BLOCKED -> "승인 대기"
        HubStatus.DONE -> "완료"
        HubStatus.WORKING -> "작업 중"
        HubStatus.UNKNOWN -> "미확인"
    }

val Confidence.label: String
    get() = when (this) {
        Confidence.HIGH -> "신뢰도 높음"
        Confidence.MEDIUM -> "신뢰도 보통"
        Confidence.LOW -> "신뢰도 낮음"
        Confidence.UNCONFIRMED -> "미확인"
    }

/**
 * 상태 추론 규칙입니다. `now`를 인자로 받아 단위 테스트에서 시간을 고정할 수 있습니다.
 *
 * - 종류별로 만료 시간을 다르게 둡니다(모두의AI 리뷰 반영).
 *   `done`·`working`은 30분, `blocked`는 놓치면 안 되는 상태라 6시간, 분류 불가는 30분입니다.
 * - 허브에서 해당 앱을 직접 열었으면 `blocked`는 해결 신호로 보고 미확인으로 낮춥니다.
 *   단, "열었음"은 "해결됨"의 확정이 아니므로 신뢰도는 낮게 둡니다.
 */
object StatusInference {
    /** 완료·진행 이벤트가 미확인으로 강등되는 시간입니다. */
    const val STALE_MS: Long = 30L * 60L * 1000L

    /** 승인 대기 이벤트를 유지하는 시간입니다(놓치면 안 되는 상태). */
    const val BLOCKED_STALE_MS: Long = 6L * 60L * 60L * 1000L

    /** 실패·오류로 막힌 상태는 승인 대기보다 짧게 유지합니다. */
    const val ERROR_STALE_MS: Long = 2L * 60L * 60L * 1000L

    /** 이벤트 종류·사유별 만료 시간입니다. */
    fun staleMsFor(type: HubEventType, reason: BlockedReason = BlockedReason.NONE): Long = when (type) {
        HubEventType.BLOCKED -> if (reason == BlockedReason.ERROR) ERROR_STALE_MS else BLOCKED_STALE_MS
        HubEventType.DONE, HubEventType.WORKING, HubEventType.UNKNOWN -> STALE_MS
    }

    fun isStale(event: AppEventEntity, now: Long): Boolean {
        val type = HubEventType.fromKey(event.eventType)
        val reason = if (type == HubEventType.BLOCKED) {
            NotificationClassifier.blockedReasonOf(event.evidence)
        } else {
            BlockedReason.NONE
        }
        return now - event.detectedAt >= staleMsFor(type, reason)
    }

    fun infer(
        event: AppEventEntity?,
        now: Long = System.currentTimeMillis(),
        openedAt: Long? = null,
    ): InferredStatus {
        if (event == null) return InferredStatus(HubStatus.UNKNOWN, Confidence.UNCONFIRMED)
        val type = HubEventType.fromKey(event.eventType)
        val reason = if (type == HubEventType.BLOCKED) {
            NotificationClassifier.blockedReasonOf(event.evidence)
        } else {
            BlockedReason.NONE
        }
        // 허브에서 앱을 연 것이 이벤트보다 나중이면 '사용자 조치 대기'는 해소된 것으로 봅니다.
        // 실패·오류로 막힌 상태는 앱을 열어도 해결 여부를 알 수 없으므로 유지합니다.
        if (reason == BlockedReason.ACTION_REQUIRED && openedAt != null && openedAt >= event.detectedAt) {
            return InferredStatus(HubStatus.UNKNOWN, Confidence.LOW)
        }
        if (isStale(event, now)) return InferredStatus(HubStatus.UNKNOWN, Confidence.UNCONFIRMED)
        return when (type) {
            HubEventType.BLOCKED -> InferredStatus(HubStatus.BLOCKED, Confidence.HIGH)
            HubEventType.DONE -> InferredStatus(HubStatus.DONE, Confidence.MEDIUM)
            HubEventType.WORKING -> InferredStatus(HubStatus.WORKING, Confidence.HIGH)
            HubEventType.UNKNOWN -> InferredStatus(HubStatus.UNKNOWN, Confidence.LOW)
        }
    }
}
