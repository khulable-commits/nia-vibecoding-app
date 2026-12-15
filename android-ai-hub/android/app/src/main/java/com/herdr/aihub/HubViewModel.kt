// Room 이벤트·온보딩 선택·최근 사용·실행 로그를 화면·위젯 상태로 묶어 전달하는 ViewModel입니다.
package com.herdr.aihub

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class HubUiState(
    val events: List<AppEventEntity> = emptyList(),
    val onboarding: OnboardingState = OnboardingState(),
    val launchLog: List<LaunchLogEntry> = emptyList(),
    val lastUsedByPackage: Map<String, Long?> = emptyMap(),
    /** 허브에서 마지막으로 연 시각입니다. 승인 대기 상태를 미확인으로 낮추는 데 씁니다. */
    val openedAtByPackage: Map<String, Long> = emptyMap(),
    val listenerEnabled: Boolean = false,
)

class HubViewModel(application: Application) : AndroidViewModel(application) {
    private val hubApp = application as HubApplication
    private val onboardingStore = OnboardingPreferences(application)
    private val launcher = LauncherRepository(application)
    private val usageRepository = UsageRepository(application)
    private val launchOpenStore = LaunchOpenStore(application)

    private val launchLog = MutableStateFlow<List<LaunchLogEntry>>(emptyList())
    private val lastUsed = MutableStateFlow<Map<String, Long?>>(emptyMap())
    private val listenerEnabled = MutableStateFlow(NotificationsAccess.isListenerEnabled(application))

    /** combine은 5개 흐름까지 타입이 있는 오버로드를 쓰므로 사용 기록과 실행 시각을 먼저 묶습니다. */
    private val usageAndOpened = combine(lastUsed, launchOpenStore.openedAtByPackage) { usage, opened ->
        usage to opened
    }

    val uiState: StateFlow<HubUiState> = combine(
        hubApp.database.events().observeRecent(),
        onboardingStore.state,
        launchLog,
        usageAndOpened,
        listenerEnabled,
    ) { events, onboarding, log, usageAndOpenedValue, listener ->
        HubUiState(
            events = events,
            onboarding = onboarding,
            launchLog = log,
            lastUsedByPackage = usageAndOpenedValue.first,
            openedAtByPackage = usageAndOpenedValue.second,
            listenerEnabled = listener,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), HubUiState())

    /** 카드 탭: 딥링크 → 런처 순서로 시도하고 결과를 로그에 남깁니다. */
    fun launch(packageName: String) {
        val openedAt = System.currentTimeMillis()
        val outcome = launcher.launch(packageName)
        val entry = LaunchLogEntry(
            appLabel = HubApps.labelOf(packageName),
            outcome = outcome,
            at = openedAt,
        )
        launchLog.update { current -> (listOf(entry) + current).take(MAX_LOG) }
        // 앱을 열었으면 승인 대기 상태를 미확인으로 낮출 수 있도록 시각을 남깁니다.
        viewModelScope.launch { launchOpenStore.markOpened(packageName, openedAt) }
    }

    fun completeCurrentStep(granted: Boolean) {
        viewModelScope.launch { onboardingStore.recordCurrentStep(granted) }
    }

    /** 사용자가 요청하면 저장된 근거 문구를 모두 지웁니다(최소 보관·사용자 제어). */
    fun deleteAllEvents() {
        viewModelScope.launch {
            withContext(Dispatchers.IO) { hubApp.database.events().deleteAll() }
            HubWidget.refresh(getApplication())
        }
    }

    /** 화면 복귀 시 시스템 설정에서 바뀐 권한 상태를 다시 읽습니다. */
    fun refreshSystemState() {
        val enabled = NotificationsAccess.isListenerEnabled(getApplication())
        listenerEnabled.value = enabled
        viewModelScope.launch {
            if (enabled) onboardingStore.markNotificationsAllowed()
            val usageGranted = withContext(Dispatchers.IO) { usageRepository.hasPermission() }
            if (usageGranted) onboardingStore.markUsageAllowed()
            lastUsed.value = withContext(Dispatchers.IO) { usageRepository.lastUsedMap() }
        }
    }

    private companion object {
        const val MAX_LOG = 5
    }
}
