// Glance로 Room의 최신 이벤트를 읽어 상위 앱 상태를 홈 화면 위젯에 표시합니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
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

class HubGlanceWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val database = (context.applicationContext as HubApplication).database
        // 앱마다 쿼리하지 않고 한 번에 앱별 최신 이벤트를 가져옵니다.
        val latestEvents = database.events().latestPerPackage().associateBy { it.packageName }
        val now = System.currentTimeMillis()
        val openApp = actionStartActivity(Intent(context, MainActivity::class.java))

        provideContent {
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
                    val inferred = StatusInference.infer(latestEvents[app.packageName], now)
                    Row(modifier = GlanceModifier.fillMaxWidth().padding(top = 4.dp)) {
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
    }
}

class HubWidget : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = HubGlanceWidget()

    companion object {
        /** 이벤트 저장 직후와 주기 작업에서 위젯을 다시 그립니다. */
        suspend fun refresh(context: Context) {
            HubGlanceWidget().updateAll(context)
        }
    }
}
