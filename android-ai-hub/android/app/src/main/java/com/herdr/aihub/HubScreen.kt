// 폴드 메인·커버 화면에서 상태를 보여 주는 Compose 화면입니다.
package com.herdr.aihub

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.windowsizeclass.ExperimentalMaterial3WindowSizeClassApi
import androidx.compose.material3.windowsizeclass.WindowWidthSizeClass
import androidx.compose.material3.windowsizeclass.calculateWindowSizeClass
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/** 화면·위젯이 함께 쓰는 앱별 상태 묶음입니다. */
data class AppStatusUi(
    val app: HubApp,
    val latest: AppEventEntity?,
    val inferred: InferredStatus,
    val lastUsedAt: Long?,
)

private const val DASHBOARD_TICK_MS = 30_000L

@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3WindowSizeClassApi::class)
@Composable
fun HubScreen(
    state: HubUiState,
    onLaunch: (String) -> Unit,
    onOnboardingDecision: (Boolean) -> Unit,
    onOpenNotificationSettings: () -> Unit,
    onOpenUsageSettings: () -> Unit,
    onOpenBatterySettings: () -> Unit,
    onDeleteAllEvents: () -> Unit,
) {
    // 30분 무갱신 강등이 화면에서도 실제로 보이도록 주기적으로 시각을 갱신합니다.
    val now by produceState(initialValue = System.currentTimeMillis()) {
        while (true) {
            delay(DASHBOARD_TICK_MS)
            value = System.currentTimeMillis()
        }
    }

    val activity = LocalActivity.current
    val expanded = activity != null &&
        calculateWindowSizeClass(activity).widthSizeClass != WindowWidthSizeClass.Compact
    val statuses = buildStatuses(state, now)

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("폴드 AI 허브") },
                actions = {
                    Text(
                        text = if (expanded) "메인 · 2열" else "커버 · 1열",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(end = 16.dp),
                    )
                },
            )
        },
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (!state.listenerEnabled) {
                item { ListenerNoticeCard(onOpenNotificationSettings) }
            }

            item { KpiRow(statuses) }

            item { SectionTitle(if (expanded) "앱 상태 · 2열 그리드" else "앱 상태 · 2x2 컴팩트") }

            if (expanded) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        statuses.chunked(2).forEach { rowItems ->
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                rowItems.forEach { item ->
                                    AppCard(item, now, onLaunch, Modifier.weight(1f))
                                }
                                if (rowItems.size == 1) Spacer(Modifier.weight(1f))
                            }
                        }
                    }
                }
            } else {
                item { CoverCompactLayout(items = statuses, now = now, onLaunch = onLaunch) }
            }

            if (state.onboarding.usageDeclined && !state.onboarding.usageAllowed) {
                item {
                    Text(
                        text = "최근 사용 정보는 숨겨져 있어요.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            } else {
                item { SectionTitle("최근 사용") }
                item { UsageSection(statuses, now, onOpenUsageSettings) }
            }

            item { SectionTitle("최근 실행 로그") }
            item { LaunchLogSection(state.launchLog, now) }

            item { SectionTitle("수집 데이터") }
            item { DataControlSection(state.events.size, onDeleteAllEvents) }

            item { SectionTitle("이벤트 타임라인") }
            if (state.events.isEmpty()) {
                item {
                    Text(
                        text = "아직 수집된 알림이 없어요. 알림 접근을 허용하면 여기에 쌓입니다.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            } else {
                items(state.events.take(30)) { event -> EventTimelineRow(event, now) }
            }
        }

        if (state.onboarding.currentStep < 3) {
            OnboardingScreen(
                step = state.onboarding.currentStep,
                onContinue = { onOnboardingDecision(true) },
                onSkip = { onOnboardingDecision(false) },
                onOpenNotificationSettings = onOpenNotificationSettings,
                onOpenUsageSettings = onOpenUsageSettings,
                onOpenBatterySettings = onOpenBatterySettings,
            )
        }
    }
}

private fun buildStatuses(state: HubUiState, now: Long): List<AppStatusUi> =
    HubApps.all.map { app ->
        val latest = state.events.firstOrNull { it.packageName == app.packageName }
        AppStatusUi(
            app = app,
            latest = latest,
            inferred = StatusInference.infer(latest, now, state.openedAtByPackage[app.packageName]),
            lastUsedAt = state.lastUsedByPackage[app.packageName],
        )
    }

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.labelLarge,
        fontWeight = FontWeight.SemiBold,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

@Composable
private fun KpiRow(statuses: List<AppStatusUi>) {
    val counts = statuses.groupingBy { it.inferred.status }.eachCount()
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        KpiCell("승인 대기", counts[HubStatus.BLOCKED] ?: 0, Modifier.weight(1f))
        KpiCell("작업 중", counts[HubStatus.WORKING] ?: 0, Modifier.weight(1f))
        KpiCell("완료", counts[HubStatus.DONE] ?: 0, Modifier.weight(1f))
        KpiCell("미확인", counts[HubStatus.UNKNOWN] ?: 0, Modifier.weight(1f))
    }
}

@Composable
private fun KpiCell(label: String, value: Int, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
            .padding(vertical = 10.dp, horizontal = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("$value", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun AppCard(item: AppStatusUi, now: Long, onLaunch: (String) -> Unit, modifier: Modifier = Modifier) {
    ElevatedCard(modifier = modifier, onClick = { onLaunch(item.app.packageName) }) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(item.app.label, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.width(8.dp))
                Text(
                    text = item.inferred.status.label,
                    style = MaterialTheme.typography.labelMedium,
                    color = item.inferred.status.accent(),
                )
            }
            Text(
                text = item.inferred.confidence.label,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = item.latest?.evidence ?: "상태 미확인",
                style = MaterialTheme.typography.bodyMedium,
            )
            Text(
                text = item.latest?.let { "마지막 갱신 ${formatRelative(now, it.detectedAt)}" } ?: "기록 없음",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun UsageSection(statuses: List<AppStatusUi>, now: Long, onOpenUsageSettings: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .clickable { onOpenUsageSettings() }
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        val visible = statuses.filter { it.lastUsedAt != null }
        if (visible.isEmpty()) {
            Text(
                text = "사용 기록 권한이 없어 최근 사용을 표시할 수 없어요. (탭해서 설정 열기)",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            visible.forEach { item ->
                val lastUsed = item.lastUsedAt ?: return@forEach
                Row(modifier = Modifier.fillMaxWidth()) {
                    Text(item.app.label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                    Text(
                        text = formatRelative(now, lastUsed),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun LaunchLogSection(log: List<LaunchLogEntry>, now: Long) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (log.isEmpty()) {
            Text(
                text = "카드를 눌러 앱을 열면 시도 결과가 여기에 남습니다.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        } else {
            log.forEach { entry ->
                Row(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "${entry.appLabel} · ${entry.outcome.label}",
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.weight(1f),
                    )
                    Text(
                        text = formatClock(entry.at),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun ListenerNoticeCard(onOpenNotificationSettings: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
            .clickable { onOpenNotificationSettings() }
            .padding(12.dp),
    ) {
        Text("알림 접근이 꺼져 있어요", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
        Text(
            text = "설정에서 'AI Hub 알림 수집'을 켜면 상태 수집이 시작됩니다. (탭해서 설정 열기)",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/**
 * 저장된 근거 문구를 보여 주고 즉시 삭제할 수 있게 합니다(사용자 제어·최소 보관).
 * 원문은 저장하지 않고, 개인정보 패턴은 가린 뒤 최대 180자만 남깁니다.
 */
@Composable
private fun DataControlSection(eventCount: Int, onDeleteAllEvents: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text(
            text = "저장된 근거 ${eventCount}건 · 최대 7일 보관 · 원문 미저장",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        TextButton(onClick = onDeleteAllEvents, enabled = eventCount > 0) {
            Text("수집 데이터 모두 삭제")
        }
    }
}
