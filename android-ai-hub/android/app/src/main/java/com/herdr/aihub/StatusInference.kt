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
 * - 이벤트가 없거나 [STALE_MS] 이상 갱신이 없으면 `UNKNOWN`([Confidence.UNCONFIRMED])
 * - `blocked`는 문구가 명확하므로 신뢰도 높음, `done`은 확인이 필요해 보통, `working`은 진행 문구가 있을 때만 높음
 */
object StatusInference {
    const val STALE_MS: Long = 30L * 60L * 1000L

    fun isStale(event: AppEventEntity, now: Long): Boolean = now - event.detectedAt >= STALE_MS

    fun infer(event: AppEventEntity?, now: Long = System.currentTimeMillis()): InferredStatus {
        if (event == null) return InferredStatus(HubStatus.UNKNOWN, Confidence.UNCONFIRMED)
        if (isStale(event, now)) return InferredStatus(HubStatus.UNKNOWN, Confidence.UNCONFIRMED)
        return when (HubEventType.fromKey(event.eventType)) {
            HubEventType.BLOCKED -> InferredStatus(HubStatus.BLOCKED, Confidence.HIGH)
            HubEventType.DONE -> InferredStatus(HubStatus.DONE, Confidence.MEDIUM)
            HubEventType.WORKING -> InferredStatus(HubStatus.WORKING, Confidence.HIGH)
            HubEventType.UNKNOWN -> InferredStatus(HubStatus.UNKNOWN, Confidence.LOW)
        }
    }
}
