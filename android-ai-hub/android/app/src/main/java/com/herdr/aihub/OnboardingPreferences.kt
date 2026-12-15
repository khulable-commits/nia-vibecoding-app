// 알림·최근 사용·배터리 안내의 진행과 거부 상태를 DataStore에 저장합니다.
package com.herdr.aihub

import android.content.Context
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

    val state: Flow<OnboardingState> = context.onboardingDataStore.data.map { prefs ->
        OnboardingState(
            notificationsAllowed = prefs[Keys.notificationsAllowed] ?: false,
            notificationsDeclined = prefs[Keys.notificationsDeclined] ?: false,
            usageAllowed = prefs[Keys.usageAllowed] ?: false,
            usageDeclined = prefs[Keys.usageDeclined] ?: false,
            batteryReviewed = prefs[Keys.batteryReviewed] ?: false,
            batteryDeferred = prefs[Keys.batteryDeferred] ?: false,
        )
    }

    suspend fun recordCurrentDecision(state: OnboardingState, granted: Boolean) {
        context.onboardingDataStore.edit { prefs ->
            when (state.currentStep) {
                0 -> if (granted) prefs[Keys.notificationsAllowed] = true else prefs[Keys.notificationsDeclined] = true
                1 -> if (granted) prefs[Keys.usageAllowed] = true else prefs[Keys.usageDeclined] = true
                2 -> if (granted) prefs[Keys.batteryReviewed] = true else prefs[Keys.batteryDeferred] = true
            }
        }
    }
}
