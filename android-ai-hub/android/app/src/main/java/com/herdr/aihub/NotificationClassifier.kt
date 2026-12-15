// 알림 제목·본문을 이벤트 종류로 정규화합니다. Android API에 의존하지 않아 단위 테스트가 가능합니다.
package com.herdr.aihub

object NotificationClassifier {
    /** 승인·입력을 기다리는 문구입니다. */
    private val blockedMarkers = listOf(
        "승인", "입력", "허용", "확인 필요", "대기", "승인해", "확인해 주세요", "확인하세요",
    )

    /** 작업이 끝났다는 문구입니다. "승인이 완료되었습니다"처럼 종결을 뜻하는 표현을 우선합니다. */
    private val doneMarkers = listOf("완료", "도착", "끝났", "끝남", "답변", "응답")

    /** 진행 중이라는 문구입니다. 진행률(%)도 포함합니다. */
    private val workingMarkers = listOf("진행", "처리 중", "처리중", "작업 중", "작업중", "%")

    /** 사용자가 직접 조치해야 하는 상태를 뜻하는 문구입니다(승인 대기 안의 ACTION_REQUIRED). */
    private val actionRequiredMarkers = listOf(
        "승인", "입력", "허용", "확인 필요", "대기", "승인해", "확인해 주세요", "확인하세요", "로그인",
    )

    /** 작업이 실패·오류로 막힌 상태를 뜻하는 문구입니다(승인 대기 안의 ERROR). */
    private val errorMarkers = listOf(
        "실패", "오류", "에러", "차단", "불가", "제한", "연결할 수 없", "응답 없",
    )

    /**
     * "완료"가 결과 서술이 아니라 부정·조건·안내로 쓰인 경우입니다(모두의AI 리뷰 반영).
     * 예: "완료되지 않았습니다", "승인을 완료하려면", "완료 여부를 확인하세요".
     */
    private val doneNegationPattern = Regex(
        "(?:미|아직|못|안)?\\s*완료\\s*(?:되지\\s*않|못|불가|실패|취소|할\\s*수\\s*없)",
    )
    private val doneConditionPattern = Regex(
        "완료\\s*(?:하려면|하려고|하기\\s*위해|하기\\s*전|하면|해야|할\\s*수|후에?|전에?)",
    )
    private val doneMetaPattern = Regex(
        "완료\\s*(?:여부|방법|안내|조건|절차)",
    )

    const val EVIDENCE_MAX_LENGTH: Int = 180
    const val EMPTY_EVIDENCE: String = "알림 내용이 없어 상태를 확인할 수 없어요"

    /**
     * 문구에서 이벤트 종류를 고르는 규칙:
     * 1. 완료 문구가 있고 부정·조건·안내 표현이 아니면 `DONE`
     *    ("승인이 완료되었습니다"는 완료, "승인을 완료하려면"은 완료가 아님)
     * 2. 승인·입력 문구가 있으면 `BLOCKED`
     * 3. 진행 문구가 있으면 `WORKING`
     * 4. 그 외에는 `UNKNOWN`
     */
    fun classify(text: String): HubEventType {
        val normalized = normalize(text)
        if (normalized.isEmpty()) return HubEventType.UNKNOWN
        val doneClaim = containsAny(normalized, doneMarkers) && !isNonTerminalDone(normalized)
        return when {
            doneClaim -> HubEventType.DONE
            containsAny(normalized, blockedMarkers) -> HubEventType.BLOCKED
            containsAny(normalized, workingMarkers) -> HubEventType.WORKING
            else -> HubEventType.UNKNOWN
        }
    }

    /**
     * "완료"가 조건·부정·안내 문구 안에 있을 때는 완료로 승격하지 않습니다.
     * 알림 문구는 명령형·안내형이 많아 키워드 존재만으로는 미래 조건을 과거 완료로 오인합니다.
     */
    private fun isNonTerminalDone(text: String): Boolean =
        doneNegationPattern.containsMatchIn(text) ||
            doneConditionPattern.containsMatchIn(text) ||
            doneMetaPattern.containsMatchIn(text)

    /**
     * 승인 대기(BLOCKED) 안에서 사유를 나눕니다. 실패·오류는 사용자 조치와 만료 시간이 달라야 합니다.
     * 저장된 근거 문구에서 다시 계산하므로 DB 스키마 변경이 필요 없습니다.
     */
    fun blockedReasonOf(text: String): BlockedReason {
        val normalized = normalize(text)
        if (normalized.isEmpty()) return BlockedReason.NONE
        return when {
            containsAny(normalized, errorMarkers) -> BlockedReason.ERROR
            containsAny(normalized, actionRequiredMarkers) -> BlockedReason.ACTION_REQUIRED
            else -> BlockedReason.NONE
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

    private fun normalize(text: String): String =
        text.replace('\n', ' ').replace('\r', ' ').replace(Regex("\\s+"), " ").trim()

    private fun containsAny(text: String, markers: List<String>): Boolean = markers.any { text.contains(it) }
}
