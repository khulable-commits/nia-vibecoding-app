package com.herdr.aihub

import org.junit.Assert.assertEquals
import org.junit.Test

/** 온보딩 단계 계산 규칙의 단위 테스트입니다(거부해도 다음 단계로 넘어가는지 확인). */
class OnboardingStateTest {

    @Test
    fun `처음에는 알림 접근 단계다`() {
        assertEquals(0, OnboardingState().currentStep)
    }

    @Test
    fun `알림 접근을 허용하면 사용 기록 단계로 간다`() {
        assertEquals(1, OnboardingState(notificationsAllowed = true).currentStep)
    }

    @Test
    fun `알림 접근을 거부해도 다음 단계로 넘어간다`() {
        assertEquals(1, OnboardingState(notificationsDeclined = true).currentStep)
    }

    @Test
    fun `사용 기록을 건너뛰면 배터리 안내 단계로 간다`() {
        val state = OnboardingState(notificationsAllowed = true, usageDeclined = true)
        assertEquals(2, state.currentStep)
    }

    @Test
    fun `배터리 안내까지 처리하면 온보딩이 끝난다`() {
        val state = OnboardingState(
            notificationsAllowed = true,
            usageAllowed = true,
            batteryDeferred = true,
        )
        assertEquals(3, state.currentStep)
    }

    @Test
    fun `모두 거부해도 온보딩은 끝난다`() {
        val state = OnboardingState(
            notificationsDeclined = true,
            usageDeclined = true,
            batteryDeferred = true,
        )
        assertEquals(3, state.currentStep)
    }
}
