// 앱 전체 테마(네온 다크)입니다. 품질 우선·네온 다크 컨셉을 Material3 색상으로 옮겼습니다.
package com.herdr.aihub

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val NeonPrimary = Color(0xFF00D8FF)
private val NeonSecondary = Color(0xFF7C5CFF)
private val NeonBlocked = Color(0xFFFFB020)
private val NeonDone = Color(0xFF38E08E)
private val NeonWorking = Color(0xFF00D8FF)

private val DarkColors = darkColorScheme(
    primary = NeonPrimary,
    onPrimary = Color(0xFF00131A),
    secondary = NeonSecondary,
    tertiary = NeonDone,
    background = Color(0xFF070B12),
    onBackground = Color(0xFFE6EDF7),
    surface = Color(0xFF101827),
    onSurface = Color(0xFFE6EDF7),
    surfaceVariant = Color(0xFF18233A),
    onSurfaceVariant = Color(0xFFB4C2DA),
    error = NeonBlocked,
)

private val LightColors = lightColorScheme(
    primary = Color(0xFF00708A),
    secondary = NeonSecondary,
    tertiary = Color(0xFF00855A),
)

@Composable
fun AiHubTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content,
    )
}

/** 상태별 강조 색입니다. */
fun HubStatus.accent(): Color = when (this) {
    HubStatus.BLOCKED -> NeonBlocked
    HubStatus.DONE -> NeonDone
    HubStatus.WORKING -> NeonWorking
    HubStatus.UNKNOWN -> Color(0xFF8A94A6)
}
