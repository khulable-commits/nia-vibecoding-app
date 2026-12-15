// Glance로 Room의 최신 이벤트를 읽어 상위 네 앱 상태를 홈 화면에 표시하는 위젯입니다.
package com.herdr.aihub

import android.content.Context
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.layout.Column
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.text.Text

private val widgetApps = listOf(
    "ai.pickle.app" to "피클",
    "com.muse.ai" to "뮤즈",
    "com.anthropic.claude" to "클로드",
    "com.google.android.apps.bard" to "제미나이",
)

class HubGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val database = (context.applicationContext as HubApplication).database
        val latestEvents = widgetApps.associate { (packageName, _) ->
            packageName to database.events().latest(packageName)
        }
        provideContent {
            Column(modifier = GlanceModifier.fillMaxWidth().padding(12.dp)) {
                Text("폴드 AI 허브")
                widgetApps.forEach { (packageName, label) ->
                    val inferred = StatusInference.infer(latestEvents[packageName])
                    Text("$label · ${inferred.status}")
                }
            }
        }
    }
}

class HubWidget : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HubGlanceWidget()

    companion object {
        suspend fun refresh(context: Context) {
            HubGlanceWidget().updateAll(context)
        }
    }
}
