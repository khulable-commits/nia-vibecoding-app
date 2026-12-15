// 위젯의 앱별 행 클릭을 받아 해당 앱의 딥링크를 여는 중계 Activity입니다.
// Glance 액션이 넘긴 패키지명(extra)을 화이트리스트로 검증한 뒤 LauncherRepository에 맡깁니다.
// extra가 비어 있는 런처 환경을 대비해 인텐트 data(경로)도 대체값으로 읽습니다.
package com.herdr.aihub

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle

/** 위젯 클릭을 받아 곧바로 다른 앱을 열기 때문에 자체 런치 화면이 없습니다(lint CustomSplashScreen 예외). */
@SuppressLint("CustomSplashScreen")
class WidgetLaunchActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val packageName = intent?.getStringExtra(WidgetActionKeys.PACKAGE_NAME)
            ?: intent?.data?.lastPathSegment
        if (packageName != null && HubApps.byPackage(packageName) != null) {
            LauncherRepository(applicationContext).launch(packageName)
        }
        finish()
    }
}
