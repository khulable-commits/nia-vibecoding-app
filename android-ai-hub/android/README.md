# AI Hub for Galaxy Fold — Android 구현

갤럭시 폴드용 "모바일 herdr". 폰에 설치된 AI 앱(피클·뮤즈·클로드·제미나이)의 알림을
`NotificationListenerService`로 수집해 **승인 대기 / 완료 / 작업 중 / 미확인** 상태를
폴드 한 화면(커버 2x2 · 메인 2열)과 홈 위젯에 보여 주고, 카드를 탭하면 공식 딥링크로
해당 앱을 엽니다.

> 2026-12-15 기준 **AGP 8.7.3 + Kotlin 2.0.21 + Gradle 8.9 + JDK 17**에서
> `:app:assembleDebug`(APK 생성), `:app:testDebugUnitTest`(45건, 실패 0), `:app:lintDebug`(오류 0)를 통과했습니다.
> 같은 날 모두의AI(`vibe.aitestbed.kr`) 리뷰를 받아 지적분을 반영했습니다 — 정리: `docs/REVIEW-RESPONSE.md`.

## 바로 빌드·실행하기

준비물: **JDK 17**, Android SDK **platform 35**, **build-tools 35.0.0**.

```bash
cd android

# 1) SDK 경로 지정 (Android Studio에서 열면 자동 생성되기도 합니다)
echo "sdk.dir=$HOME/Android/Sdk" > local.properties     # Windows: sdk.dir=C\:\\Users\\<이름>\\AppData\\Local\\Android\\Sdk

# 2) 빌드 · 테스트 · 설치
./gradlew :app:assembleDebug          # app/build/outputs/apk/debug/app-debug.apk
./gradlew :app:testDebugUnitTest      # 단위 테스트 45건
./gradlew :app:installDebug           # 연결된 폰/에뮬레이터에 설치
```

Android Studio에서는 `android/` 폴더를 **Open** 하면 Gradle Wrapper 8.9가 자동으로
내려받아집니다(별도 Gradle 설치 불필요). `local.properties`는 커밋하지 않습니다.

### 버전 고정 정책
모든 버전은 `gradle/libs.versions.toml`에 있습니다. 무분별한 업그레이드 대신
"빌드가 검증된 조합"을 고정했습니다. 올릴 때는 카탈로그만 고치고 아래 두 명령으로
다시 검증하세요.

## 폴더 구조

```
android/
├─ gradlew, gradlew.bat, gradle/wrapper/      Gradle 8.9 Wrapper
├─ gradle.properties                          useAndroidX 등 공통 설정
├─ gradle/libs.versions.toml                  버전 카탈로그
├─ settings.gradle.kts                        저장소·모듈
├─ build.gradle.kts                           플러그인(AGP·Kotlin·Kapt·Compose)
├─ docs/REVIEW-REQUEST.md                     모두의AI 리뷰 요청서
├─ docs/REVIEW-RESPONSE.md                    모두의AI 리뷰 답변 요약과 반영 내역
└─ app/
   ├─ build.gradle.kts
   ├─ proguard-rules.pro
   └─ src/
      ├─ main/
      │  ├─ AndroidManifest.xml               서비스·위젯·queries(패키지 가시성)
      │  ├─ java/com/herdr/aihub/
      │  │  ├─ HubApps.kt                     앱 레지스트리(패키지·표시명·딥링크)
      │  │  ├─ NotificationListener.kt        알림 수집·필터·저장
      │  │  ├─ NotificationClassifier.kt      문구 → 이벤트 종류(순수 함수)
      │  │  ├─ NotificationPrivacyFilter.kt   근거 문구 개인정보 마스킹
      │  │  ├─ AppEventEntity.kt / AppEventDao.kt / HubDatabase.kt   Room
      │  │  ├─ StatusInference.kt             상태·신뢰도 추론, 30분 강등
      │  │  ├─ HubViewModel.kt                상태 combine
      │  │  ├─ HubScreen.kt                   커버/메인 분기 화면
      │  │  ├─ CoverCompactLayout.kt          커버 2x2
      │  │  ├─ EventTimeline.kt               타임라인 행
      │  │  ├─ OnboardingScreen.kt / OnboardingPreferences.kt  3단계 온보딩
      │  │  ├─ NotificationsAccess.kt / UsageRepository.kt / BatteryOptimizationHelper.kt
      │  │  ├─ HubWidget.kt / WidgetRefreshWorker.kt / WidgetRefreshScheduler.kt   Glance + WorkManager
      │  │  ├─ WidgetLaunchActivity.kt        위젯 행 클릭 중계 Activity
      │  │  ├─ LaunchOpenStore.kt             패키지별 마지막 열람 시각(DataStore)
      │  │  ├─ HubApplication.kt / MainActivity.kt / Theme.kt / HubTime.kt
      │  └─ res/                              테마·위젯 정보·아이콘·문자열
      └─ test/java/com/herdr/aihub/           단위 테스트 42건
```

## 동작 원리

1. **수집** — `NotificationListenerService`가 `HubApps.packages` 화이트리스트만 통과시키고
   나머지는 원문을 읽지 않고 폐기합니다. `ongoing` 알림과 그룹 요약 알림은 건너뜁니다.
2. **정규화** — `NotificationClassifier`가 문구를 `done > blocked > working > unknown`
   우선순위로 분류합니다. "완료"가 조건·목적·부정·안내 표현(완료하려면 / 완료하기 위해 /
   완료 후 / 완료되지 않 / 완료 실패 / 완료 여부)에 있으면 완료로 승격하지 않습니다.
   `NotificationPrivacyFilter`가 전화번호·이메일·인증번호·주민번호·카드번호를 가린 뒤
   제목+본문을 180자로 잘라 근거 문구를 만듭니다.
3. **저장** — Room에 (패키지, 종류, 감지 시각, 근거, 중복 키)만 저장합니다. 중복 키는
   `패키지:종류:분단위:문구해시`라 같은 알림이 반복돼도 한 건으로 합쳐집니다.
   7일이 지난 이벤트는 저장 직후 정리하고, 화면의 '수집 데이터'에서 즉시 전부 지울 수 있습니다.
4. **추론** — `StatusInference`가 최신 이벤트로 상태·신뢰도를 계산합니다. 만료는 종류별로
   다릅니다 — **완료·진행·미확인 30분, 승인 대기 6시간**. 허브에서 그 앱을 나중에 열었다면
   승인 대기는 미확인(신뢰도 낮음)으로 낮춥니다. 시각을 인자로 받아 테스트에서 고정합니다.
5. **표시** — 폴드가 펼쳐지면(WindowSizeClass Expanded) 2열 카드, 접히면(Compact) 2x2
   그리드. 화면은 30초마다 시각을 다시 계산해 강등이 바로 보입니다.
6. **위젯** — Glance 위젯이 `latestPerPackage()` 한 번의 쿼리로 4개 앱 상태를 그립니다.
   **행을 누르면** `WidgetLaunchActivity`(중계 Activity)가 패키지명을 받아 그 앱의 딥링크를
   열고, 빈 영역을 누르면 허브 앱이 열립니다. 갱신은 이벤트 저장 직후 **20초 디바운스**
   (`WidgetRefreshScheduler`)와 **WorkManager 15분 주기**로 하며, `updatePeriodMillis`는
   0으로 꺼 둡니다(30분 미만 주기는 시스템이 지원하지 않음).
7. **실행** — 카드 탭 → 공식 딥링크(예: `pickle://hub/tasks`) 시도 →
   실패하면 `getLaunchIntentForPackage` 런처 인텐트로 폴백. 결과는 화면의
   '최근 실행 로그'에 남습니다.

## 권한 흐름 (3단계 온보딩)

| 단계 | 권한 | 거부했을 때 |
|---|---|---|
| 1 | 알림 접근(`BIND_NOTIFICATION_LISTENER_SERVICE`) | 상태·타임라인 수집 불가(위젯은 미확인 표시). 온보딩은 계속 진행 |
| 2 | 사용 기록(`PACKAGE_USAGE_STATS`, 선택) | '최근 사용' 칸만 숨기고 나머지는 정상 |
| 3 | 배터리 최적화 예외(안내) | 감지가 지연될 수 있음. 앱은 계속 동작 |

권한 화면에서 돌아오면 `LifecycleResumeEffect`가 실제 권한 상태를 다시 읽어
온보딩 단계를 자동으로 통과 처리합니다.

## ADB로 확인하기

```bash
# 알림 접근 허용 (설정 화면에서 직접 켜도 됩니다)
adb shell settings put secure enabled_notification_listeners com.herdr.aihub/.NotificationListener
adb shell am start -a android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
adb shell am start -a android.settings.USAGE_ACCESS_SETTINGS

# 수집 중인 알림 확인
adb shell dumpsys notification --noredact

# 테스트 알림 보내 수집 동작 확인
adb shell cmd notification post -t "피클" -S bigtext "tag1" "승인이 필요합니다"

# WorkManager 주기 작업 확인
adb shell dumpsys jobscheduler | grep -A3 herdr

# 위젯 갱신
adb shell am broadcast -a android.appwidget.action.APPWIDGET_UPDATE
```

## 딥링크 표

| 앱 | 예시 딥링크 | 실패 시 |
|---|---|---|
| 피클 | `pickle://hub/tasks` | `ACTION_MAIN` 런처 인텐트 |
| 뮤즈 | `muse://home` | `ACTION_MAIN` 런처 인텐트 |
| 클로드 | `claude://chat` | `ACTION_MAIN` 런처 인텐트 |
| 제미나이 | `gemini://assistant` | `ACTION_MAIN` 런처 인텐트 |

> 실제 패키지명·딥링크는 배포 전 각 제공사의 현재 문서와 설치된 앱 정보로 다시 확인해야
> 합니다. 바꿀 곳은 `HubApps.kt` 한 곳입니다(매니페스트 `<queries>`도 함께 갱신).

## 삼성 One UI 주의사항

- 절전·백그라운드 사용 제한에서 허브가 제한되면 알림 수집이 지연됩니다.
  **설정 → 배터리 → 백그라운드 사용 제한 → 절전 예외 앱**에서 확인.
- 리스너가 끊기면 `onListenerDisconnected()`에서 5초 뒤 `requestRebind()`로 스스로 다시
  붙습니다(Foreground Service를 추가하지 않음 — 삼성 절전은 FGS에도 제한을 겁니다).
- `ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`(목록 화면)만 열고, 예외를 직접 요청하는
  `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`는 쓰지 않습니다(Play 심사 리스크).
  그래서 매니페스트에서 `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` 권한도 제거했습니다.
- 알림 문구는 각 앱 업데이트로 바뀔 수 있습니다. `NotificationClassifier`의 마커 목록과
  `NotificationClassifierTest`를 함께 손보세요.

## 테스트

```bash
./gradlew :app:testDebugUnitTest
```

- `StatusInferenceTest` 15건 — 상태 매핑, 종류·사유별 만료(30분 / 승인 대기 6시간 / 오류 2시간)
  경계값, 허브 열람 후 승인 대기 하락과 오류 유지, 미래 시각, 라벨.
- `NotificationClassifierTest` 13건 — 완료·승인·진행 우선순위("승인이 완료되었습니다"는
  완료), 조건·부정·안내 표현 가드, 승인 대기 사유 구분, 근거 180자 절단, 이벤트 키 매핑.
- `NotificationPrivacyFilterTest` 6건 — 전화번호·이메일·인증번호·주민번호·카드번호 마스킹,
  길이 제한, 빈 값 대체.
- `OnboardingStateTest` 6건 — 거부해도 다음 단계로 넘어가는 단계 계산.
- `HubTimeTest` 5건 — 상대·절대 시각 표기.

## 알려진 한계

- 실기기 검증은 각 앱의 실제 알림 문구에 의존합니다. 문구가 바뀌면 분류 규칙을 고쳐야
  합니다.
- 알림 원문은 저장하지 않고, 근거 문구도 전화번호·이메일·인증번호·주민번호·카드번호를
  가린 뒤 최대 180자만 남깁니다. 그래도 대화 일부가 담길 수 있으니 개인정보 고지에 명시하세요.
- Room 코드 생성은 **KSP**(`com.google.devtools.ksp` 2.0.21-1.0.28)를 사용합니다.
  kapt의 "Kotlin 2.0 미지원 → 1.9 폴백" 경고가 없어졌고 빌드도 더 빠릅니다.

## 개인정보 처리 고지문 (앱 내·README 공통)

- **수집 대상**: 사용자가 켠 알림 접근 권한 범위에서, 화이트리스트 4개 앱의 알림 문구 일부
- **수집 목적**: 앱별 작업 상태 요약, 홈 위젯·화면 표시
- **저장 범위**: 상태 분류 결과, 앱 패키지명, 최대 180자 근거 문구(개인정보 패턴 마스킹),
  감지 시각, 중복 방지 키
- **저장 위치**: 사용자 기기 내부 Room DB (외부 전송 없음)
- **보유 기간**: 최대 7일, 이후 자동 삭제. 화면의 '수집 데이터 모두 삭제'로 즉시 삭제 가능
- **제외 대상**: 화이트리스트에 없는 앱의 알림은 원문을 읽지 않고 폐기
- **사용자 제어**: 알림 접근 해제, 사용 기록 권한 해제, 수집 데이터 즉시 삭제
- **백업**: Android 자동 백업 대상에 포함될 수 있어, 배포 시 `android:allowBackup`
  정책과 Play 데이터 보안 신고 문구를 실제 동작과 일치시켜야 합니다.
- **Play 데이터 보안**: 기기 밖 전송이 없고 분석·크래시 SDK도 알림 내용을 보내지 않을 때만
  '수집하지 않음'으로 신고합니다.
