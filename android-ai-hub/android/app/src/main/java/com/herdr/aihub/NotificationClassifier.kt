// 알림 제목·본문을 이벤트 종류로 정규화합니다. Android API에 의존하지 않아 단위 테스트가 가능합니다.
package com.herdr.aihub

object NotificationClassifier {
    /** 승인·입력을 기다리는 문구입니다. */
    private val blockedMarkers = listOf("승인", "입력", "허용", "확인 필요", "대기")

    /** 작업이 끝났다는 문구입니다. "승인이 완료되었습니다"처럼 종결을 뜻하는 표현을 우선합니다. */
    private val doneMarkers = listOf("완료", "도착", "끝났", "끝남", "답변", "응답")

    /** 진행 중이라는 문구입니다. 진행률(%)도 포함합니다. */
    private val workingMarkers = listOf("진행", "처리 중", "처리중", "작업 중", "작업중", "%")

    /**
     * "완료"가 들어 있어도 종결이 아닌 조건·부정 표현입니다.
     * 예: "승인을 완료하려면" 은 승인 대기이므로 완료로 분류하면 안 됩니다.
     */
    private val doneConditionalMarkers = listOf(
        "완료하려면",
        "완료해야",
        "완료되지 않",
        "완료 못",
        "완료 전",
    )

    const val EVIDENCE_MAX_LENGTH: Int = 180
    const val EMPTY_EVIDENCE: String = "알림 내용이 없어 상태를 확인할 수 없어요"

    /**
     * 문구에서 이벤트 종류를 고르는 규칙:
     * 1. 완료 문구가 있고 조건·부정 표현이 없으면 `DONE`
     *    ("승인이 완료되었습니다"는 완료, "승인을 완료하려면"은 완료가 아님)
     * 2. 승인·입력 문구가 있으면 `BLOCKED`
     * 3. 진행 문구가 있으면 `WORKING`
     * 4. 그 외에는 `UNKNOWN`
     */
    fun classify(text: String): HubEventType {
        val normalized = text.replace('\n', ' ').trim()
        if (normalized.isEmpty()) return HubEventType.UNKNOWN
        val doneClaim = containsAny(normalized, doneMarkers) && !containsAny(normalized, doneConditionalMarkers)
        return when {
            doneClaim -> HubEventType.DONE
            containsAny(normalized, blockedMarkers) -> HubEventType.BLOCKED
            containsAny(normalized, workingMarkers) -> HubEventType.WORKING
            else -> HubEventType.UNKNOWN
        }
    }

    /** 제목과 본문을 합쳐 저장할 짧은 근거 문구를 만듭니다(원문 전체는 저장하지 않습니다). */
    fun evidence(title: CharSequence?, text: CharSequence?): String {
        val joined = listOfNotNull(title?.toString()?.trim(), text?.toString()?.trim())
            .filter { it.isNotEmpty() }
            .joinToString(" ")
            .replace(Regex("\\s+"), " ")
        return joined.take(EVIDENCE_MAX_LENGTH).ifBlank { EMPTY_EVIDENCE }
    }

    private fun containsAny(text: String, markers: List<String>): Boolean = markers.any { text.contains(it) }
}
