// 선택 권한인 사용 기록(UsageStatsManager)을 읽어 앱별 최근 사용 시각을 제공합니다.
package com.herdr.aihub

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Process

class UsageRepository(private val context: Context) {

    /** 사용 기록 접근이 허용되어 있는지 확인합니다. 거부되면 '최근 사용' 칸만 숨깁니다. */
    fun hasPermission(): Boolean {
        val appOps = context.getSystemService(AppOpsManager::class.java) ?: return false
        val mode = appOps.unsafeCheckOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName,
        )
        return mode == AppOpsManager.MODE_ALLOWED
    }

    /**
     * 허브가 관리하는 앱들의 최근 사용 시각을 **한 번의 쿼리**로 모읍니다.
     * 권한이 없으면 빈 맵을 돌려주고 화면은 '최근 사용' 칸을 숨깁니다.
     */
    fun lastUsedMap(): Map<String, Long?> {
        if (!hasPermission()) return emptyMap()
        val usageStatsManager = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
            ?: return emptyMap()
        val end = System.currentTimeMillis()
        val start = end - LOOKBACK_MS
        val stats = runCatching {
            usageStatsManager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start, end)
        }.getOrNull() ?: return emptyMap()

        return HubApps.all.associate { app ->
            val lastUsed = stats.orEmpty()
                .asSequence()
                .filter { it.packageName == app.packageName && it.lastTimeUsed > 0 }
                .maxOfOrNull { it.lastTimeUsed }
            app.packageName to lastUsed
        }
    }

    private companion object {
        const val LOOKBACK_MS = 7L * 24L * 60L * 60L * 1000L
    }
}
