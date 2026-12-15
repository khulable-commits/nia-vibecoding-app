// Glance로 Room의 최신 이벤트를 읽어 상위 앱 상태를 홈 화면 위젯에 표시합니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.Action
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

/** 위젯 클릭이 넘겨주는 값의 키입니다. 인텐트 extra 이름과 같아야 합니다. */
object WidgetActionKeys {
    const val PACKAGE_NAME = "hub.package_name"

    /** 행마다 PendingIntent가 섞이지 않도록 action과 data(패키지 URI)를 함께 씁니다. */
    const val ACTION_OPEN_APP = "com.herdr.aihub.action.OPEN_HUB_APP"
    val packageName = ActionParameters.Key<String>(PACKAGE_NAME)
}

class HubGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val appContext = context.applicationContext
        val database = (appContext as HubApplication).database
        // 앱마다 쿼리하지 않고 한 번에 앱별 최신 이벤트를 가져옵니다.
        val latestEvents = database.events().latestPerPackage().associateBy { it.packageName }
        val openedAt = LaunchOpenStore(appContext).openedAtMap()
        val now = System.currentTimeMillis()
        val openApp = actionStartActivity(Intent(appContext, MainActivity::class.java))
        provideContent {
            HubWidgetContent(appContext, latestEvents, openedAt, now, openApp)
        }
    }
}

/**
 * 위젯 본문입니다. 행을 누르면 [WidgetLaunchActivity]를 거쳐 그 앱의 딥링크가 열립니다.
 * Glance 1.1.1의 `actionStartActivity`는 대상 Activity와 파라미터를 클릭 시점에 확정하므로,
 * 원격 프로세스에서 외부 앱 인텐트를 직접 만들지 않고 중계 Activity로 넘깁니다.
 */
@Composable
internal fun HubWidgetContent(
    context: Context,
    latestEvents: Map<String, AppEventEntity>,
    openedAt: Map<String, Long>,
    now: Long,
    openApp: Action,
) {
    Column(
        modifier = GlanceModifier
            .fillMaxWidth()
            .padding(12.dp)
            .clickable(openApp),
    ) {
        Text(
            text = "폴드 AI 허브",
            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Medium),
        )
        HubApps.all.forEach { app ->
            val inferred = StatusInference.infer(latestEvents[app.packageName], now, openedAt[app.packageName])
            val rowIntent = Intent(context, WidgetLaunchActivity::class.java)
                .setAction(WidgetActionKeys.ACTION_OPEN_APP)
                .setData(
                    Uri.Builder()
                        .scheme("fold-ai-hub")
                        .authority("widget")
                        .appendPath(app.packageName)
                        .build(),
                )
            val rowAction = actionStartActivity(
                rowIntent,
                actionParametersOf(WidgetActionKeys.packageName to app.packageName),
            )
            Row(
                modifier = GlanceModifier
                    .fillMaxWidth()
                    .padding(top = 4.dp)
                    .clickable(rowAction),
            ) {
                Text(
                    text = app.label,
                    style = TextStyle(fontSize = 13.sp, fontWeight = FontWeight.Medium),
                )
                Text(
                    text = "  ${inferred.status.label}",
                    style = TextStyle(fontSize = 13.sp),
                )
            }
        }
    }
}

class HubWidget : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HubGlanceWidget()

    companion object {
        /** 이벤트 저장 직후와 주기 작업에서 위젯을 다시 그립니다. */
        suspend fun refresh(context: Context) {
            runCatching { HubGlanceWidget().updateAll(context) }
        }
    }
}
