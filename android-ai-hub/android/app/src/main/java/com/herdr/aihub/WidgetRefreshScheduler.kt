// 위젯 갱신 시점을 한 곳에서 정합니다.
// 15분 주기 재계산과, 알림 직후 20초 디바운스 갱신을 함께 관리합니다(모두의AI 리뷰 반영).
package com.herdr.aihub

import android.content.Context
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

object WidgetRefreshScheduler {
    private const val PERIODIC_WORK_NAME = "hub-widget-refresh"
    private const val IMMEDIATE_WORK_NAME = "hub-widget-refresh-now"

    /** WorkManager 최소 주기(15분)로 상태를 다시 계산합니다. updatePeriodMillis는 0으로 꺼 둡니다. */
    const val INTERVAL_MINUTES: Long = 15L

    /** 알림이 여러 건 몰려도 위젯을 한 번만 다시 그리도록 20초 뒤로 미룹니다. */
    const val DEBOUNCE_SECONDS: Long = 20L

    fun schedulePeriodic(context: Context) {
        val request = PeriodicWorkRequestBuilder<WidgetRefreshWorker>(INTERVAL_MINUTES, TimeUnit.MINUTES)
            .build()
        runCatching {
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                PERIODIC_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request,
            )
        }
    }

    /** 이벤트 저장 직후 호출합니다. 같은 작업이 예약돼 있으면 새 요청으로 교체해 마지막 것만 실행됩니다. */
    fun requestDebouncedRefresh(context: Context) {
        val request = OneTimeWorkRequestBuilder<WidgetRefreshWorker>()
            .setInitialDelay(DEBOUNCE_SECONDS, TimeUnit.SECONDS)
            .build()
        runCatching {
            WorkManager.getInstance(context).enqueueUniqueWork(
                IMMEDIATE_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                request,
            )
        }
    }
}
