package com.herdr.aihub

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** 상태 추론 규칙을 시간 고정으로 검증하는 JVM 단위 테스트입니다. */
class StatusInferenceTest {

    private val now = 1_700_000_000_000L

    private fun event(type: String, detectedAt: Long = now - 1_000L): AppEventEntity = AppEventEntity(
        packageName = "ai.pickle.app",
        eventType = type,
        detectedAt = detectedAt,
        evidence = "테스트 근거",
        dedupeKey = "test-key",
    )

    @Test
    fun `이벤트가 없으면 미확인이다`() {
        val result = StatusInference.infer(null, now)
        assertEquals(HubStatus.UNKNOWN, result.status)
        assertEquals(Confidence.UNCONFIRMED, result.confidence)
    }

    @Test
    fun `승인 대기 이벤트는 신뢰도 높음으로 판정한다`() {
        val result = StatusInference.infer(event("blocked"), now)
        assertEquals(HubStatus.BLOCKED, result.status)
        assertEquals(Confidence.HIGH, result.confidence)
    }

    @Test
    fun `완료 이벤트는 신뢰도 보통으로 판정한다`() {
        val result = StatusInference.infer(event("done"), now)
        assertEquals(HubStatus.DONE, result.status)
        assertEquals(Confidence.MEDIUM, result.confidence)
    }

    @Test
    fun `진행 이벤트는 작업 중으로 판정한다`() {
        val result = StatusInference.infer(event("working"), now)
        assertEquals(HubStatus.WORKING, result.status)
        assertEquals(Confidence.HIGH, result.confidence)
    }

    @Test
    fun `모르는 종류의 이벤트는 신뢰도 낮은 미확인이다`() {
        val result = StatusInference.infer(event("unknown"), now)
        assertEquals(HubStatus.UNKNOWN, result.status)
        assertEquals(Confidence.LOW, result.confidence)
    }

    @Test
    fun `대소문자가 다른 종류 값은 인식하지 못한다`() {
        val result = StatusInference.infer(event("BLOCKED"), now)
        assertEquals(HubStatus.UNKNOWN, result.status)
        assertEquals(Confidence.LOW, result.confidence)
    }

    @Test
    fun `정확히 30분이 지나면 미확인으로 강등한다`() {
        val result = StatusInference.infer(event("blocked", now - StatusInference.STALE_MS), now)
        assertEquals(HubStatus.UNKNOWN, result.status)
        assertEquals(Confidence.UNCONFIRMED, result.confidence)
    }

    @Test
    fun `30분 직전까지는 상태를 유지한다`() {
        val result = StatusInference.infer(event("blocked", now - (StatusInference.STALE_MS - 1)), now)
        assertEquals(HubStatus.BLOCKED, result.status)
    }

    @Test
    fun `기기 시계가 앞서 미래 시각으로 기록돼도 상태를 유지한다`() {
        val result = StatusInference.infer(event("done", now + 5_000L), now)
        assertEquals(HubStatus.DONE, result.status)
        assertFalse(StatusInference.isStale(event("done", now + 5_000L), now))
    }

    @Test
    fun `오래된 승인 대기 이벤트는 미확인이다`() {
        val old = event("blocked", now - (31L * 60L * 1000L))
        assertTrue(StatusInference.isStale(old, now))
        assertEquals(HubStatus.UNKNOWN, StatusInference.infer(old, now).status)
    }

    @Test
    fun `상태와 신뢰도에 한국어 라벨이 있다`() {
        assertEquals("승인 대기", HubStatus.BLOCKED.label)
        assertEquals("미확인", HubStatus.UNKNOWN.label)
        assertEquals("신뢰도 높음", Confidence.HIGH.label)
    }
}
