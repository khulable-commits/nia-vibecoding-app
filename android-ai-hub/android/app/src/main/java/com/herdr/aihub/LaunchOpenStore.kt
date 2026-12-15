// 허브에서 앱을 마지막으로 연 시각을 저장합니다.
// 승인 대기 상태를 "사용자가 앱을 열어 확인했다"는 신호로 낮추는 데 씁니다(모두의AI 리뷰 반영).
package com.herdr.aihub

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.launchDataStore by preferencesDataStore(name = "hub_launch")

class LaunchOpenStore(private val context: Context) {

    /** 패키지별 마지막 실행 시각입니다. 화면과 위젯이 함께 씁니다. */
    val openedAtByPackage: Flow<Map<String, Long>> = context.launchDataStore.data.map { prefs ->
        HubApps.packages.mapNotNull { packageName ->
            prefs[longPreferencesKey(keyOf(packageName))]?.let { packageName to it }
        }.toMap()
    }

    suspend fun openedAtMap(): Map<String, Long> = openedAtByPackage.first()

    suspend fun markOpened(packageName: String, at: Long = System.currentTimeMillis()) {
        context.launchDataStore.edit { prefs ->
            prefs[longPreferencesKey(keyOf(packageName))] = at
        }
    }

    private fun keyOf(packageName: String): String = "opened_at:$packageName"
}
