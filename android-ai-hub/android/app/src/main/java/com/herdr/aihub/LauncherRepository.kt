// 공식 딥링크를 먼저 열고 실패하면 앱 런처로 전환하는 저장소입니다.
package com.herdr.aihub

import android.content.Context
import android.content.Intent
import android.net.Uri

class LauncherRepository(private val context: Context) {
    private val links = mapOf("ai.pickle.app" to "pickle://hub/tasks", "com.muse.ai" to "muse://home", "com.anthropic.claude" to "claude://chat", "com.google.android.apps.bard" to "gemini://assistant")
    fun launch(packageName: String) {
        val linkIntent = Intent(Intent.ACTION_VIEW, Uri.parse(links[packageName] ?: return)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { context.startActivity(linkIntent) }.getOrElse { context.packageManager.getLaunchIntentForPackage(packageName)?.also { it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); context.startActivity(it) } }
    }
}
