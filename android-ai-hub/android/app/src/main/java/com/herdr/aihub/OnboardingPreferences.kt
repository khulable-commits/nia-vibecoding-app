// 알림·최근 사용·배터리 안내의 진행과 거부 상태를 DataStore에 저장합니다.
package com.herdr.aihub

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.onboardingDataStore by preferencesDataStore(name = "hub_onboarding")

data class OnboardingState(
    val notificationsAllowed: Boolean = false,
    val notificationsDeclined: Boolean = false,
    val usageAllowed: Boolean = false,
    val usageDeclined: Boolean = false,
    val batteryReviewed: Boolean = false,
    val batteryDeferred: Boolean = false,
) {
    /** 0: 알림 접근, 1: 사용 기록, 2: 배터리 예외, 3: 온보딩 완료 */
    val currentStep: Int
        get() = when {
            !notificationsAllowed && !notificationsDeclined -> 0
            !usageAllowed && !usageDeclined -> 1
            !batteryReviewed && !batteryDeferred -> 2
            else -> 3
        }
}

class OnboardingPreferences(private val context: Context) {
    private object Keys {
        val notificationsAllowed = booleanPreferencesKey("notifications_allowed")
        val notificationsDeclined = booleanPreferencesKey("notifications_declined")
        val usageAllowed = booleanPreferencesKey("usage_allowed")
        val usageDeclined = booleanPreferencesKey("usage_declined")
        val batteryReviewed = booleanPreferencesKey("battery_reviewed")
        val batteryDeferred = booleanPreferencesKey("battery_deferred")
    }

    val state: Flow<OnboardingState> = context.onboardingDataStore.data.map { prefs -> read(prefs) }

    /**
     * 지금 단계의 선택을 기록합니다. 단계 판단과 기록을 같은 DataStore 트랜잭션에서 처리해
     * 화면이 구독 중이 아니어도 엉뚱한 단계가 저장되지 않습니다.
     */
    suspend fun recordCurrentStep(granted: Boolean) {
        context.onboardingDataStore.edit { prefs ->
            when (read(prefs).currentStep) {
                0 -> if (granted) {
                    prefs[Keys.notificationsAllowed] = true
                    prefs[Keys.notificationsDeclined] = false
                } else {
                    prefs[Keys.notificationsDeclined] = true
                }

                1 -> if (granted) {
                    prefs[Keys.usageAllowed] = true
                    prefs[Keys.usageDeclined] = false
                } else {
                    prefs[Keys.usageDeclined] = true
                }

                2 -> if (granted) {
                    prefs[Keys.batteryReviewed] = true
                    prefs[Keys.batteryDeferred] = false
                } else {
                    prefs[Keys.batteryDeferred] = true
                }
            }
        }
    }

    /** 시스템 설정에서 알림 접근을 실제로 켠 것이 확인되면 1단계를 통과 처리합니다. */
    suspend fun markNotificationsAllowed() {
        context.onboardingDataStore.edit { prefs ->
            prefs[Keys.notificationsAllowed] = true
            prefs[Keys.notificationsDeclined] = false
        }
    }

    /** 사용 기록 권한이 실제로 허용되면 2단계도 통과 처리합니다. */
    suspend fun markUsageAllowed() {
        context.onboardingDataStore.edit { prefs ->
            prefs[Keys.usageAllowed] = true
            prefs[Keys.usageDeclined] = false
        }
    }

    private fun read(prefs: Preferences): OnboardingState = OnboardingState(
        notificationsAllowed = prefs[Keys.notificationsAllowed] ?: false,
        notificationsDeclined = prefs[Keys.notificationsDeclined] ?: false,
        usageAllowed = prefs[Keys.usageAllowed] ?: false,
        usageDeclined = prefs[Keys.usageDeclined] ?: false,
        batteryReviewed = prefs[Keys.batteryReviewed] ?: false,
        batteryDeferred = prefs[Keys.batteryDeferred] ?: false,
    )
}
