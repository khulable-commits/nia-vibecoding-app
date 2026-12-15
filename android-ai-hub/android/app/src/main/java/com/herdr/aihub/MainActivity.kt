// 앱 진입점입니다. ViewModel의 Room 상태를 Compose 화면에 전달하고 권한 설정 이동을 연결합니다.
package com.herdr.aihub

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            AiHubTheme {
                val viewModel: HubViewModel = viewModel()
                val state by viewModel.uiState.collectAsStateWithLifecycle()

                // 설정 화면에서 돌아올 때마다 실제 권한 상태를 다시 읽습니다.
                LifecycleResumeEffect(Unit) {
                    viewModel.refreshSystemState()
                    onPauseOrDispose { }
                }

                HubScreen(
                    state = state,
                    onLaunch = { packageName -> viewModel.launch(packageName) },
                    onOnboardingDecision = { granted -> viewModel.completeCurrentStep(granted) },
                    onOpenNotificationSettings = { NotificationsAccess.openListenerSettings(this) },
                    onOpenUsageSettings = { NotificationsAccess.openUsageAccessSettings(this) },
                    onOpenBatterySettings = { BatteryOptimizationHelper.request(this) },
                    onDeleteAllEvents = { viewModel.deleteAllEvents() },
                )
            }
        }
    }
}
