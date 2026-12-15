// 접은(커버) 화면에서 한눈에 보는 2x2 상태 그리드입니다.
package com.herdr.aihub

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/** 커버 화면용 2x2 컴팩트 그리드: 앱 이름 · 상태 · 마지막 갱신만 보여 주고 탭하면 딥링크로 엽니다. */
@Composable
fun CoverCompactLayout(
    items: List<AppStatusUi>,
    now: Long,
    onLaunch: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items.chunked(2).forEach { row ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                row.forEach { item ->
                    CompactCell(
                        item = item,
                        now = now,
                        onLaunch = onLaunch,
                        modifier = Modifier.weight(1f),
                    )
                }
                if (row.size == 1) {
                    // 홀수 개일 때 빈 칸을 채워 2열 정렬을 유지합니다.
                    Column(modifier = Modifier.weight(1f)) {}
                }
            }
        }
    }
}

@Composable
private fun CompactCell(
    item: AppStatusUi,
    now: Long,
    onLaunch: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
            .clickable { onLaunch(item.app.packageName) }
            .padding(horizontal = 12.dp, vertical = 10.dp),
    ) {
        Text(item.app.label, style = MaterialTheme.typography.labelLarge)
        Text(
            text = item.inferred.status.label,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = item.inferred.status.accent(),
        )
        Text(
            text = item.latest?.let { formatRelative(now, it.detectedAt) } ?: "기록 없음",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
