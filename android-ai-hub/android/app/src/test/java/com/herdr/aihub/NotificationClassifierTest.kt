package com.herdr.aihub

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** 알림 문구 → 이벤트 종류 정규화 규칙의 단위 테스트입니다. */
class NotificationClassifierTest {

    @Test
    fun `승인 요청 문구는 승인 대기로 분류한다`() {
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("승인이 필요합니다"))
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("내용을 입력해 주세요"))
    }

    @Test
    fun `완료 문구는 완료로 분류한다`() {
        assertEquals(HubEventType.DONE, NotificationClassifier.classify("작업이 완료되었습니다"))
        assertEquals(HubEventType.DONE, NotificationClassifier.classify("새 응답이 도착했습니다"))
    }

    @Test
    fun `승인과 완료가 같이 있으면 완료를 우선한다`() {
        assertEquals(HubEventType.DONE, NotificationClassifier.classify("승인이 완료되었습니다"))
    }

    @Test
    fun `완료가 조건·부정 표현으로 쓰이면 완료로 보지 않는다`() {
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("승인을 완료하려면 대화를 확인하세요"))
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("완료 전에 승인이 필요합니다"))
        assertEquals(HubEventType.WORKING, NotificationClassifier.classify("작업이 완료되지 않아 진행 중입니다"))
    }

    @Test
    fun `진행 문구와 퍼센트는 작업 중으로 분류한다`() {
        assertEquals(HubEventType.WORKING, NotificationClassifier.classify("처리 중입니다"))
        assertEquals(HubEventType.WORKING, NotificationClassifier.classify("진행률 42%"))
    }

    @Test
    fun `완료가 조건·부정·안내 표현이면 완료로 보지 않는다`() {
        // 모두의AI 리뷰 1번: 조건절·목적절·부정절의 "완료"는 DONE 후보에서 먼저 제외합니다.
        listOf(
            "승인을 완료하려면 대화를 확인하세요",
            "완료 전에 승인이 필요합니다",
            "완료하기 위해 승인이 필요합니다",
            "완료 여부를 확인하세요",
        ).forEach { text ->
            assertNotEquals("$text 는 완료가 아니다", HubEventType.DONE, NotificationClassifier.classify(text))
        }
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("승인을 완료하려면 대화를 확인하세요"))
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("완료 전에 승인이 필요합니다"))
        assertEquals(HubEventType.BLOCKED, NotificationClassifier.classify("완료하기 위해 승인이 필요합니다"))
    }

    @Test
    fun `완료 부정 표현은 완료로 분류하지 않는다`() {
        listOf(
            "작업이 아직 완료되지 않았습니다",
            "업로드 완료 실패",
            "처리 완료 취소",
            "완료할 수 없습니다",
        ).forEach { text ->
            assertNotEquals(text, HubEventType.DONE, NotificationClassifier.classify(text))
        }
        assertEquals(HubEventType.WORKING, NotificationClassifier.classify("작업이 완료되지 않아 진행 중입니다"))
    }

    @Test
    fun `완료가 결과 서술문이면 다른 표현이 섞여도 완료다`() {
        assertEquals(HubEventType.DONE, NotificationClassifier.classify("승인이 완료되었습니다. 확인해 주세요"))
        assertEquals(HubEventType.DONE, NotificationClassifier.classify("문서 제출이 완료되었습니다"))
        assertEquals(HubEventType.DONE, NotificationClassifier.classify("작업 완료"))
    }

    @Test
    fun `승인 대기 사유를 근거 문구에서 구분한다`() {
        assertEquals(BlockedReason.ACTION_REQUIRED, NotificationClassifier.blockedReasonOf("승인이 필요합니다"))
        assertEquals(BlockedReason.ACTION_REQUIRED, NotificationClassifier.blockedReasonOf("추가 정보를 입력해 주세요"))
        assertEquals(BlockedReason.ERROR, NotificationClassifier.blockedReasonOf("업로드 오류가 발생했습니다"))
        assertEquals(BlockedReason.ERROR, NotificationClassifier.blockedReasonOf("승인 처리 실패"))
        assertEquals(BlockedReason.NONE, NotificationClassifier.blockedReasonOf("안녕하세요"))
    }

    @Test
    fun `아무 표시가 없는 문구는 미확인이다`() {
        assertEquals(HubEventType.UNKNOWN, NotificationClassifier.classify("안녕하세요"))
        assertEquals(HubEventType.UNKNOWN, NotificationClassifier.classify(""))
    }

    @Test
    fun `제목과 본문을 합쳐 근거 문구를 만든다`() {
        val evidence = NotificationClassifier.evidence("피클", "승인이 필요합니다")
        assertEquals("피클 승인이 필요합니다", evidence)
    }

    @Test
    fun `근거 문구는 최대 길이로 자르고 빈 값은 안내 문구로 대체한다`() {
        val long = NotificationClassifier.evidence("t", "가".repeat(500))
        assertEquals(NotificationClassifier.EVIDENCE_MAX_LENGTH, long.length)
        assertEquals(NotificationClassifier.EMPTY_EVIDENCE, NotificationClassifier.evidence(null, "   "))
        assertTrue(NotificationClassifier.evidence(null, null).isNotEmpty())
    }

    @Test
    fun `이벤트 종류 키는 DB 문자열과 일치한다`() {
        assertEquals("blocked", HubEventType.BLOCKED.key)
        assertEquals("done", HubEventType.DONE.key)
        assertEquals("working", HubEventType.WORKING.key)
        assertEquals("unknown", HubEventType.UNKNOWN.key)
        assertEquals(HubEventType.WORKING, HubEventType.fromKey("working"))
        assertEquals(HubEventType.UNKNOWN, HubEventType.fromKey("이상한값"))
    }
}
