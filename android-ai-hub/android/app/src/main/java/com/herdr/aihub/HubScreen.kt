// Fold 메인 화면에서 Room 이벤트와 저장된 온보딩 상태를 동적으로 보여주는 Compose UI입니다.
package com.herdr.aihub

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

private val hubPackages = listOf(
    "ai.pickle.app" to "피클",
    "com.muse.ai" to "뮤즈",
    "com.anthropic.claude" to "클로드",
    "com.google.android.apps.bard" to "제미나이",
)

@Composable
fun HubScreen(state: HubUiState, onLaunch: (String) -> Unit, onOnboardingDecision: (Boolean) -> Unit) {
    Scaffold(topBar = { TopAppBar(title = { Text("폴드 AI 허브") }) }) { padding ->
        Column(
            modifier = Modifier.padding(padding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("AI 알림 관제", style = MaterialTheme.typography.labelLarge)
            if (state.onboarding.currentStep < 3) {
                OnboardingScreen(
                    step = state.onboarding.currentStep,
                    onContinue = { onOnboardingDecision(true) },
                    onSkip = { onOnboardingDecision(false) },
                )
            } else {
                val usageMessage = if (state.onboarding.usageDeclined) "최근 사용 정보는 숨겨져 있어요." else "최근 사용 정보를 함께 표시합니다."
                Text(usageMessage, style = MaterialTheme.typography.bodySmall)
            }
            hubPackages.forEach { (pkg, label) ->
                val latest = state.events.firstOrNull { it.packageName == pkg }
                val inferred = StatusInference.infer(latest)
                ElevatedCard(modifier = Modifier.fillMaxWidth(), onClick = { onLaunch(pkg) }) {
                    Column(Modifier.padding(16.dp)) {
                        Text(label)
                        Text("${inferred.status} · ${inferred.confidence}")
                        Text(latest?.evidence ?: "상태 미확인")
                    }
                }
            }
            EventTimeline(state.events)
        }
    }
}
