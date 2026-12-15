package com.herdr.aihub

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** 저장 직전 근거 문구에서 개인정보 패턴을 가리는 규칙을 검증합니다(모두의AI 리뷰 10번). */
class NotificationPrivacyFilterTest {

    @Test
    fun `전화번호를 가린다`() {
        val masked = NotificationPrivacyFilter.minimize("승인 요청: 010-3252-2461 으로 확인")
        assertFalse(masked.contains("3252"))
        assertTrue(masked.contains("[전화번호]"))
    }

    @Test
    fun `이메일을 가린다`() {
        val masked = NotificationPrivacyFilter.minimize("답장은 khul.able@gmail.com 으로")
        assertFalse(masked.contains("khul.able"))
        assertTrue(masked.contains("[이메일]"))
    }

    @Test
    fun `인증번호를 가린다`() {
        val masked = NotificationPrivacyFilter.minimize("인증번호 49201 을 입력해 주세요")
        assertFalse(masked.contains("49201"))
        assertTrue(masked.contains("[인증번호]"))
    }

    @Test
    fun `주민등록번호와 카드번호를 가린다`() {
        val masked = NotificationPrivacyFilter.minimize("주민 900101-1234567 / 카드 1234-5678-9012-3456")
        assertFalse(masked.contains("900101-1234567"))
        assertFalse(masked.contains("1234-5678-9012-3456"))
        assertTrue(masked.contains("[주민번호]"))
        assertTrue(masked.contains("[카드번호]"))
    }

    @Test
    fun `민감 정보가 없으면 문구만 정리한다`() {
        assertEquals("승인이 필요합니다", NotificationPrivacyFilter.minimize("  승인이   필요합니다 "))
    }

    @Test
    fun `최대 길이를 넘으면 자르고 빈 값은 안내 문구로 대체한다`() {
        val long = NotificationPrivacyFilter.minimize("가".repeat(400))
        assertEquals(NotificationPrivacyFilter.MAX_LENGTH, long.length)
        assertEquals(NotificationClassifier.EMPTY_EVIDENCE, NotificationPrivacyFilter.minimize("   "))
    }
}
