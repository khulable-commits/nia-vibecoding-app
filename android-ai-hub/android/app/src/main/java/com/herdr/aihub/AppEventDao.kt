// Room 이벤트를 읽고 중복 없이 저장하는 접근 인터페이스입니다.
package com.herdr.aihub

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface AppEventDao {
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(event: AppEventEntity)

    @Query("SELECT * FROM app_events ORDER BY detectedAt DESC")
    fun observeAll(): Flow<List<AppEventEntity>>

    @Query("SELECT * FROM app_events WHERE packageName = :packageName ORDER BY detectedAt DESC LIMIT 1")
    suspend fun latest(packageName: String): AppEventEntity?
}
