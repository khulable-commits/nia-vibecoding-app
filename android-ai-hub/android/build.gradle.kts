// 프로젝트 전체 빌드 설정입니다. 버전은 gradle/libs.versions.toml을 사용합니다.
plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.ksp) apply false
    alias(libs.plugins.kotlin.compose) apply false
}
