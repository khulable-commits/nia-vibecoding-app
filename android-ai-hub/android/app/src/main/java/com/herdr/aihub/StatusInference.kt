// 알림 문구와 갱신 시각에서 작업 상태와 신뢰도를 추론합니다.
package com.herdr.aihub

enum class HubStatus { BLOCKED, DONE, WORKING, UNKNOWN }
enum class Confidence { HIGH, MEDIUM, LOW, UNCONFIRMED }
data class InferredStatus(val status: HubStatus, val confidence: Confidence)

object StatusInference {
    private const val STALE_MS = 30 * 60 * 1000L
    fun infer(event: AppEventEntity?, now: Long = System.currentTimeMillis()): InferredStatus {
        if (event == null || now - event.detectedAt >= STALE_MS) return InferredStatus(HubStatus.UNKNOWN, Confidence.UNCONFIRMED)
        return when (event.eventType) {
            "blocked" -> InferredStatus(HubStatus.BLOCKED, Confidence.HIGH)
            "done" -> InferredStatus(HubStatus.DONE, Confidence.MEDIUM)
            "working" -> InferredStatus(HubStatus.WORKING, Confidence.HIGH)
            else -> InferredStatus(HubStatus.UNKNOWN, Confidence.LOW)
        }
    }
}
