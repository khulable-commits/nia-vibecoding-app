package com.herdr.aihub

import org.junit.Assert.assertEquals
import org.junit.Test

/** 시각 표기 유틸의 경계값 테스트입니다. */
class HubTimeTest {

    private val now = 1_700_000_000_000L

    @Test
    fun `1분 미만은 방금 전으로 표시한다`() {
        assertEquals("방금 전", formatRelative(now, now))
        assertEquals("방금 전", formatRelative(now, now - 59_000L))
    }

    @Test
    fun `분·시간 단위로 표시한다`() {
        assertEquals("1분 전", formatRelative(now, now - 60_000L))
        assertEquals("29분 전", formatRelative(now, now - 29 * 60_000L))
        assertEquals("1시간 전", formatRelative(now, now - 60L * 60_000L))
        assertEquals("23시간 전", formatRelative(now, now - 23L * 60L * 60_000L))
    }

    @Test
    fun `하루가 넘으면 날짜로 표시한다`() {
        val text = formatRelative(now, now - 25L * 60L * 60_000L)
        assertEquals(true, text.contains("/"))
    }

    @Test
    fun `미래 시각은 시계 시각으로 표시한다`() {
        val text = formatRelative(now, now + 5_000L)
        assertEquals(true, text.contains(":"))
    }

    @Test
    fun `시계 시각은 시분 두 자리로 표시한다`() {
        assertEquals(5, formatClock(now).length)
    }
}
