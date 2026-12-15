// 알림 제목·본문을 이벤트 종류로 정규화합니다. Android API에 의존하지 않아 단위 테스트가 가능합니다.
package com.herdr.aihub

object NotificationClassifier {
    /** 승인·입력을 기다리는 문구입니다. */
    private val blockedMarkers = listOf("승인", "입력", "허용", "확인 필요", "대기")

    /** 작업이 끝났다는 문구입니다. "승인이 완료되었습니다"처럼 종결을 뜻하는 표현을 우선합니다. */
    private val doneMarkers = listOf("완료", "도착", "끝났", "끝남", "답변", "응답")

    /** 진행 중이라는 문구입니다. 진행률(%)도 포함합니다. */
    private val workingMarkers = listOf("진행", "처리 중", "처리중", "작업 중", "작업중", "%")

    const val EVIDENCE_MAX_LENGTH: Int = 180
    const val EMPTY_EVIDENCE: String = "알림 내용이 없어 상태를 확인할 수 없어요"

    /**
     * 문구에서 이벤트 종류를 고르는 규칙:
     * 1. 완료 문구가 있으면 `DONE` ("승인이 완료되었습니다"를 승인 대기로 오인하지 않기 위해)
     * 2. 승인·입력 문구가 있으면 `BLOCKED`
     * 3. 진행 문구가 있으면 `WORKING`
     * 4. 그 외에는 `UNKNOWN`
     */
    fun classify(text: String): HubEventType {
        val normalized = text.replace('\n', ' ').trim()
        if (normalized.isEmpty()) return HubEventType.UNKNOWN
        return when {
            containsAny(normalized, doneMarkers) -> HubEventType.DONE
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
