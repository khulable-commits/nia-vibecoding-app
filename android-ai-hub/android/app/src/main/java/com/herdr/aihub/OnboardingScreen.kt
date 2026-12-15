// 권한 단계와 거부 시 달라지는 기능을 분명히 설명하는 3단계 온보딩입니다.
package com.herdr.aihub

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

@Composable
fun OnboardingScreen(
    step: Int,
    onContinue: () -> Unit,
    onSkip: () -> Unit,
    onOpenNotificationSettings: () -> Unit,
    onOpenUsageSettings: () -> Unit,
    onOpenBatterySettings: () -> Unit,
) {
    val safeStep = step.coerceIn(0, 2)
    val title = listOf("알림 접근은 필수예요", "최근 사용은 선택이에요", "배터리 예외를 안내해요")[safeStep]
    val detail = when (safeStep) {
        0 -> "허용하지 않으면 알림 상태와 타임라인을 수집할 수 없어요. 기존 화면과 위젯은 미확인 상태로 유지됩니다."
        1 -> "건너뛰면 최근 사용 정보만 숨기고 알림 상태, 타임라인, 위젯은 계속 동작합니다."
        else -> "나중에 선택하면 알림 감지가 지연될 수 있어요. 알림 수집과 화면 표시는 계속 동작합니다."
    }
    val openLabel = when (safeStep) {
        0 -> "설정 열기"
        1 -> "사용 기록 설정"
        else -> "배터리 설정"
    }
    val openSettings = when (safeStep) {
        0 -> onOpenNotificationSettings
        1 -> onOpenUsageSettings
        else -> onOpenBatterySettings
    }
    val continueLabel = when (safeStep) {
        0 -> "허용하고 계속"
        1 -> "허용하고 계속"
        else -> "안내 확인"
    }
    val skipLabel = when (safeStep) {
        0 -> "허용 안 함"
        1 -> "이번에는 건너뛰기"
        else -> "나중에"
    }

    AlertDialog(
        onDismissRequest = onSkip,
        title = { Text(title) },
        text = { Text(detail) },
        confirmButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                TextButton(onClick = openSettings) { Text(openLabel) }
                Button(onClick = onContinue) { Text(continueLabel) }
            }
        },
        dismissButton = { TextButton(onClick = onSkip) { Text(skipLabel) } },
    )
}
