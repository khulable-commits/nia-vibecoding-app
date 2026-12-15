// 수집된 정규화 이벤트를 시간순으로 보여주는 Compose 목록입니다.
package com.herdr.aihub

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun EventTimeline(events: List<AppEventEntity>) { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { Text("이벤트 타임라인", style = MaterialTheme.typography.titleMedium); events.take(20).forEach { event -> ListItem(headlineContent = { Text(event.eventType) }, supportingContent = { Text(event.evidence) }, overlineContent = { Text(event.packageName) }) } } }
