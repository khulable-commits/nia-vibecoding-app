// 앱 시작 시 Room 데이터베이스를 공유하는 Application 클래스입니다.
package com.herdr.aihub

import android.app.Application
import androidx.room.Room

class HubApplication : Application() {
    val database by lazy { Room.databaseBuilder(this, HubDatabase::class.java, "hub.db").build() }
}
