// 접은 화면에서 빠르게 볼 수 있는 2x2 상태 레이아웃입니다.
package com.herdr.aihub

import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun CoverCompactLayout(events: List<AppEventEntity>) {
    val names = listOf("피클", "뮤즈", "클로드", "제미나이")
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) { names.chunked(2).forEach { row -> Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { row.forEach { name -> Text(name, Modifier.weight(1f).padding(8.dp)) } } }
}
