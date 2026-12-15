// Room 이벤트와 온보딩 선택을 화면·위젯 상태로 묶어 전달하는 ViewModel입니다.
package com.herdr.aihub

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class HubUiState(
    val events: List<AppEventEntity> = emptyList(),
    val onboarding: OnboardingState = OnboardingState(),
)

class HubViewModel(application: Application) : AndroidViewModel(application) {
    private val hubApp = application as HubApplication
    private val onboardingStore = OnboardingPreferences(application)

    val uiState = combine(
        hubApp.database.events().observeAll(),
        onboardingStore.state,
    ) { events, onboarding -> HubUiState(events = events, onboarding = onboarding) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), HubUiState())

    fun completeCurrentStep(granted: Boolean) = viewModelScope.launch {
        onboardingStore.recordCurrentDecision(uiState.value.onboarding, granted)
    }
}
