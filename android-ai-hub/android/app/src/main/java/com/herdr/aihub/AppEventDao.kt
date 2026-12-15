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
    suspend fun insert(event: AppEventEntity): Long

    @Query("SELECT * FROM app_events ORDER BY detectedAt DESC, id DESC LIMIT :limit")
    fun observeRecent(limit: Int = 200): Flow<List<AppEventEntity>>

    @Query("SELECT * FROM app_events WHERE packageName = :packageName ORDER BY detectedAt DESC, id DESC LIMIT 1")
    suspend fun latest(packageName: String): AppEventEntity?

    /** 위젯이 한 번의 쿼리로 앱별 최신 이벤트를 가져오도록 합니다. */
    @Query("SELECT * FROM app_events WHERE id IN (SELECT MAX(id) FROM app_events GROUP BY packageName)")
    suspend fun latestPerPackage(): List<AppEventEntity>

    @Query("SELECT * FROM app_events ORDER BY detectedAt DESC, id DESC LIMIT :limit")
    suspend fun recent(limit: Int): List<AppEventEntity>

    @Query("DELETE FROM app_events WHERE detectedAt < :cutoff")
    suspend fun pruneBefore(cutoff: Long): Int

    /** 사용자가 요청한 즉시 삭제입니다. */
    @Query("DELETE FROM app_events")
    suspend fun deleteAll(): Int

    @Query("DELETE FROM app_events WHERE packageName = :packageName")
    suspend fun deleteByPackageName(packageName: String): Int

    @Query("SELECT COUNT(*) FROM app_events")
    suspend fun count(): Int
}
