package com.herdr.aihub

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** 상태 추론 규칙을 시간 고정으로 검증하는 JVM 단위 테스트입니다. */
class StatusInferenceTest {

    private val now = 1_700_000_000_000L

    private fun event(type: String, detectedAt: Long = now - 1_000L, evidence: String = "테스트 근거"): AppEventEntity = AppEventEntity(
        packageName = "ai.pickle.app",
        eventType = type,
        detectedAt = detectedAt,
        evidence = evidence,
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
    fun `완료와 진행은 30분이 지나면 미확인으로 강등한다`() {
        listOf("done", "working").forEach { type ->
            val stale = event(type, now - StatusInference.STALE_MS)
            assertTrue("$type 은 30분 뒤 만료", StatusInference.isStale(stale, now))
            assertEquals(HubStatus.UNKNOWN, StatusInference.infer(stale, now).status)
        }
    }

    @Test
    fun `승인 대기는 30분이 지나도 유지된다`() {
        val result = StatusInference.infer(event("blocked", now - StatusInference.STALE_MS), now)
        assertEquals(HubStatus.BLOCKED, result.status)
        assertFalse(StatusInference.isStale(event("blocked", now - (6L * 60L * 60L * 1000L - 1L)), now))
    }

    @Test
    fun `승인 대기는 6시간이 지나면 미확인으로 강등한다`() {
        val stale = event("blocked", now - StatusInference.BLOCKED_STALE_MS)
        assertTrue(StatusInference.isStale(stale, now))
        assertEquals(HubStatus.UNKNOWN, StatusInference.infer(stale, now).status)
    }

    @Test
    fun `허브에서 앱을 연 뒤에는 승인 대기를 미확인으로 낮춘다`() {
        val blocked = event("blocked", now - 60_000L, evidence = "승인이 필요합니다")
        val opened = StatusInference.infer(blocked, now, openedAt = now - 1_000L)
        assertEquals(HubStatus.UNKNOWN, opened.status)
        assertEquals(Confidence.LOW, opened.confidence)
    }

    @Test
    fun `앱을 열기 전 이벤트라면 승인 대기를 유지한다`() {
        val blocked = event("blocked", now - 1_000L, evidence = "승인이 필요합니다")
        val result = StatusInference.infer(blocked, now, openedAt = now - 60_000L)
        assertEquals(HubStatus.BLOCKED, result.status)
    }

    @Test
    fun `실패로 막힌 상태는 앱을 열어도 유지한다`() {
        val error = event("blocked", now - 60_000L, evidence = "업로드 오류가 발생했습니다")
        val result = StatusInference.infer(error, now, openedAt = now - 1_000L)
        assertEquals(HubStatus.BLOCKED, result.status)
    }

    @Test
    fun `실패로 막힌 상태는 2시간이 지나면 미확인이다`() {
        val stale = event("blocked", now - StatusInference.ERROR_STALE_MS, evidence = "업로드 오류가 발생했습니다")
        assertTrue(StatusInference.isStale(stale, now))
        assertEquals(HubStatus.UNKNOWN, StatusInference.infer(stale, now).status)
    }

    @Test
    fun `기기 시계가 앞서 미래 시각으로 기록돼도 상태를 유지한다`() {
        val result = StatusInference.infer(event("done", now + 5_000L), now)
        assertEquals(HubStatus.DONE, result.status)
        assertFalse(StatusInference.isStale(event("done", now + 5_000L), now))
    }

    @Test
    fun `오래된 승인 대기 이벤트는 미확인이다`() {
        val old = event("blocked", now - (7L * 60L * 60L * 1000L))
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
