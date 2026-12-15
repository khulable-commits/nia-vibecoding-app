// 공식 딥링크를 먼저 열고 실패하면 앱 런처 인텐트로 전환하며, 시도 결과를 돌려줍니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import android.net.Uri

enum class LaunchOutcome {
    DEEPLINK_OK,
    APP_LAUNCHER_OK,
    NOT_INSTALLED,
    FAILED,
    ;

    val label: String
        get() = when (this) {
            DEEPLINK_OK -> "딥링크로 열림"
            APP_LAUNCHER_OK -> "앱 런처로 열림"
            NOT_INSTALLED -> "앱이 설치되어 있지 않음"
            FAILED -> "열지 못함"
        }
}

class LauncherRepository(private val context: Context) {
    /**
     * 1) 공식 딥링크 시도 → 2) 실패하면 홈 런처 인텐트 → 3) 둘 다 실패하면 결과만 돌려줍니다.
     * 결과는 화면의 '최근 실행 로그'에 남깁니다.
     */
    fun launch(packageName: String): LaunchOutcome {
        val hubApp = HubApps.byPackage(packageName)

        if (hubApp != null) {
            val deepLink = Intent(Intent.ACTION_VIEW, Uri.parse(hubApp.deepLink))
            if (start(deepLink)) return LaunchOutcome.DEEPLINK_OK
        }

        val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
            ?: return LaunchOutcome.NOT_INSTALLED
        return if (start(launchIntent)) LaunchOutcome.APP_LAUNCHER_OK else LaunchOutcome.FAILED
    }

    /** 앱을 열 수 있는지(설치 여부)를 패키지 가시성 규칙 안에서 확인합니다. */
    fun isInstalled(packageName: String): Boolean =
        context.packageManager.getLaunchIntentForPackage(packageName) != null

    private fun start(intent: Intent): Boolean {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return runCatching { context.startActivity(intent) }.isSuccess
    }
}

data class LaunchLogEntry(
    val appLabel: String,
    val outcome: LaunchOutcome,
    val at: Long,
)
