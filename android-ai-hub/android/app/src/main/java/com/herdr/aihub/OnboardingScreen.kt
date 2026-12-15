// 권한 단계와 거부 시 달라지는 기능을 분명히 설명하는 3단계 온보딩입니다.
package com.herdr.aihub

import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable

@Composable
fun OnboardingScreen(step: Int, onContinue: () -> Unit, onSkip: () -> Unit) {
    val title = listOf("알림 접근은 필수예요", "최근 사용은 선택이에요", "배터리 예외를 안내해요")[step.coerceIn(0, 2)]
    val detail = when (step) {
        0 -> "허용하지 않으면 알림 상태와 타임라인을 수집할 수 없어요. 기존 화면과 위젯은 미확인 상태로 유지됩니다."
        1 -> "건너뛰면 최근 사용 정보만 숨기고 알림 상태, 타임라인, 위젯은 계속 동작합니다."
        else -> "나중에 선택하면 감지가 지연될 수 있어요. 알림 수집과 화면 표시는 계속 동작합니다."
    }
    AlertDialog(
        onDismissRequest = onSkip,
        title = { Text(title) },
        text = { Text(detail) },
        confirmButton = { Button(onClick = onContinue) { Text(if (step == 2) "안내 확인" else "허용하고 계속") } },
        dismissButton = { TextButton(onClick = onSkip) { Text(if (step == 0) "허용 안 함" else "이번에는 건너뛰기") } },
    )
}
