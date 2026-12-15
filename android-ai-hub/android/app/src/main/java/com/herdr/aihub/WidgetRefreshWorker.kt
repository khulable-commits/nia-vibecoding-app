// 30분 무갱신 강등이 화면·위젯에 실제로 반영되도록 주기적으로 위젯을 다시 그리는 작업입니다.
package com.herdr.aihub

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

class WidgetRefreshWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        HubWidget.refresh(applicationContext)
        return Result.success()
    }

    companion object {
        private const val UNIQUE_NAME = "hub-widget-refresh"

        /** WorkManager 최소 주기(15분)로 상태를 다시 계산합니다. */
        const val INTERVAL_MINUTES: Long = 15L

        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<WidgetRefreshWorker>(INTERVAL_MINUTES, TimeUnit.MINUTES)
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                UNIQUE_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request,
            )
        }
    }
}
