// 시각 표시를 한 곳에서 처리합니다(화면·위젯 공통). 스레드 안전을 위해 java.time을 사용합니다.
package com.herdr.aihub

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private val clockFormatter: DateTimeFormatter =
    DateTimeFormatter.ofPattern("HH:mm", Locale.KOREA).withZone(ZoneId.systemDefault())
private val dateTimeFormatter: DateTimeFormatter =
    DateTimeFormatter.ofPattern("M/d HH:mm", Locale.KOREA).withZone(ZoneId.systemDefault())

fun formatClock(timestamp: Long): String = clockFormatter.format(Instant.ofEpochMilli(timestamp))

/** 지금 기준 상대 시각 표시입니다(30분 강등 기준을 눈으로 확인할 수 있게 합니다). */
fun formatRelative(now: Long, timestamp: Long): String {
    val diff = now - timestamp
    return when {
        diff < 0 -> formatClock(timestamp)
        diff < 60_000L -> "방금 전"
        diff < 60L * 60_000L -> "${diff / 60_000L}분 전"
        diff < 24L * 60L * 60_000L -> "${diff / (60L * 60_000L)}시간 전"
        else -> dateTimeFormatter.format(Instant.ofEpochMilli(timestamp))
    }
}
