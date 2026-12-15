// 알림 근거 문구에서 민감해 보이는 값을 가리고 길이를 제한합니다.
// 원문을 저장하지 않는다는 원칙을 코드로 강제하기 위한 필터입니다(모두의AI 리뷰 반영).
package com.herdr.aihub

object NotificationPrivacyFilter {
    const val MAX_LENGTH: Int = NotificationClassifier.EVIDENCE_MAX_LENGTH

    private val phonePattern = Regex("(?<!\\d)(01[016789])[-\\s]?\\d{3,4}[-\\s]?\\d{4}(?!\\d)")
    private val emailPattern = Regex("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}")
    private val otpPattern = Regex(
        "(?i)(인증\\s*(?:번호|코드)|verification\\s*code|otp)\\D{0,12}\\d{4,8}",
    )
    private val residentPattern = Regex("(?<!\\d)\\d{6}[-\\s]?[1-4]\\d{6}(?!\\d)")
    private val cardPattern = Regex("(?<!\\d)\\d{4}[-\\s]?\\d{4}[-\\s]?\\d{4}[-\\s]?\\d{4}(?!\\d)")

    /** 전화번호·이메일·인증번호·주민등록번호·카드번호를 가리고 공백을 정리해 최대 길이로 자릅니다. */
    fun minimize(raw: String): String {
        var masked = raw
            .replace(phonePattern, "[전화번호]")
            .replace(emailPattern, "[이메일]")
            .replace(otpPattern, "[인증번호]")
            .replace(residentPattern, "[주민번호]")
            .replace(cardPattern, "[카드번호]")
            .replace(Regex("\\s+"), " ")
            .trim()
        if (masked.length > MAX_LENGTH) masked = masked.take(MAX_LENGTH)
        return masked.ifBlank { NotificationClassifier.EMPTY_EVIDENCE }
    }
}
