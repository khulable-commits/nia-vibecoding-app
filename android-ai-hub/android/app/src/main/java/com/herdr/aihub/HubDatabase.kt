// AI Hub의 Room 데이터베이스 정의입니다.
package com.herdr.aihub

import androidx.room.Database
import androidx.room.RoomDatabase

@Database(entities = [AppEventEntity::class], version = 1, exportSchema = false)
abstract class HubDatabase : RoomDatabase() { abstract fun events(): AppEventDao }
