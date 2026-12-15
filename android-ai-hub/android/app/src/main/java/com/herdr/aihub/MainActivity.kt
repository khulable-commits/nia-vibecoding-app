// 앱 진입점에서 ViewModel의 Room 상태를 Compose 화면에 전달합니다.
package com.herdr.aihub

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val viewModel: HubViewModel = viewModel()
            val state by viewModel.uiState.collectAsStateWithLifecycle()
            HubScreen(
                state = state,
                onLaunch = { LauncherRepository(this).launch(it) },
                onOnboardingDecision = viewModel::completeCurrentStep,
            )
        }
    }
}
