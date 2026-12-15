// 앱 시작 시 Room 데이터베이스를 공유하고 위젯 갱신 작업을 예약하는 Application 클래스입니다.
package com.herdr.aihub

import android.app.Application
import androidx.room.Room

class HubApplication : Application() {
    val database by lazy { Room.databaseBuilder(this, HubDatabase::class.java, "hub.db").build() }

    override fun onCreate() {
        super.onCreate()
        // 상태 추론 만료(30분·6시간)가 시간이 지나도 반영되도록 주기 갱신을 걸어 둡니다.
        WidgetRefreshScheduler.schedulePeriodic(this)
    }
}
