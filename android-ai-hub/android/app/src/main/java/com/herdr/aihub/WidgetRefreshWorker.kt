// 30분·6시간 만료가 화면·위젯에 실제로 반영되도록 주기적으로 위젯을 다시 그리는 작업입니다.
package com.herdr.aihub

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

class WidgetRefreshWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        HubWidget.refresh(applicationContext)
        return Result.success()
    }

    companion object {
        /** 예전 호출부 호환용입니다. 예약은 [WidgetRefreshScheduler]가 담당합니다. */
        fun schedule(context: Context) = WidgetRefreshScheduler.schedulePeriodic(context)
    }
}
