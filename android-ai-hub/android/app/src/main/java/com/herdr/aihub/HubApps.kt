// 허브가 관리하는 AI 앱 목록과 공식 딥링크를 한 곳에서 정의합니다.
package com.herdr.aihub

data class HubApp(
    val packageName: String,
    val label: String,
    val deepLink: String,
)

object HubApps {
    val all: List<HubApp> = listOf(
        HubApp("ai.pickle.app", "피클", "pickle://hub/tasks"),
        HubApp("com.muse.ai", "뮤즈", "muse://home"),
        HubApp("com.anthropic.claude", "클로드", "claude://chat"),
        HubApp("com.google.android.apps.bard", "제미나이", "gemini://assistant"),
    )

    val packages: Set<String> = all.map { it.packageName }.toSet()

    fun byPackage(packageName: String): HubApp? = all.firstOrNull { it.packageName == packageName }

    fun labelOf(packageName: String): String = byPackage(packageName)?.label ?: packageName
}
