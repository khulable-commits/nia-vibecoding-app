// 최소 메타데이터만 저장하는 정규화 알림 이벤트 테이블입니다.
package com.herdr.aihub

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "app_events",
    indices = [
        Index(value = ["dedupeKey"], unique = true),
        // 7일 보관 정리(pruneBefore)와 최신순 조회가 인덱스를 타도록 합니다.
        Index(value = ["detectedAt"]),
        Index(value = ["packageName", "detectedAt"]),
    ],
)
data class AppEventEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val packageName: String,
    /** [HubEventType.key] 값: blocked / done / working / unknown */
    val eventType: String,
    val detectedAt: Long,
    val evidence: String,
    val dedupeKey: String,
)
