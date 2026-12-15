// Android 모듈을 포함하는 설정입니다.
import org.gradle.api.initialization.resolve.RepositoriesMode

pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "AiHubFold"
include(":app")

// 버전은 gradle/libs.versions.toml(버전 카탈로그)에서 관리합니다.
