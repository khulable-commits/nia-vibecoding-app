# 모두의AI 코드 리뷰 요청서 — 폴드 AI 허브 (android/)

> 이 문서는 `vibe.aitestbed.kr` 모두의AI 채팅창에 그대로 붙여 넣기 위한 리뷰 요청문입니다.
> 2026-12-15 기준으로 **실제 AGP 8.7.3 + Kotlin 2.0.21 + Gradle 8.9 + JDK 17**에서
> `./gradlew :app:assembleDebug`와 `:app:testDebugUnitTest`(25건)를 통과한 상태입니다.

## 1. 무엇을 만드는 앱인가

갤럭시 폴드용 "모바일 herdr". 폰에 설치된 AI 앱(피클·뮤즈·클로드·제미나이)의 **알림을
NotificationListenerService로 수집**해 `승인 대기 / 완료 / 작업 중 / 미확인` 상태를
폴드를 펼쳤을 때(메인 2열)와 접었을 때(커버 2x2) 한 화면에 보여 주고, 카드를 탭하면
공식 딥링크로 해당 앱을 엽니다.

**개인정보 원칙**: 화이트리스트 패키지 외 알림은 원문을 읽지 않고 즉시 폐기,
저장은 (이벤트 종류, 감지 시각, 180자 이내 근거 문구, 중복 방지 키)뿐, 7일 뒤 삭제.

## 2. 현재 파일 구성

| 파일 | 역할 |
|---|---|
| `HubApps.kt` | 패키지명·표시명·공식 딥링크의 단일 레지스트리 |
| `NotificationListener.kt` | 알림 수집. 화이트리스트, ongoing·그룹요약 제외, 1분+문구해시 중복 방지, 저장 후 위젯 갱신, 7일 정리 |
| `NotificationClassifier.kt` | 문구 → 이벤트 종류(완료 > 승인 > 진행 > 미확인 우선순위). Android 비의존이라 JVM 테스트 |
| `AppEventEntity.kt` / `AppEventDao.kt` / `HubDatabase.kt` | Room. dedupeKey unique, `latestPerPackage()` 단일 쿼리 |
| `StatusInference.kt` | 이벤트 → 상태·신뢰도. 30분 무갱신이면 미확인으로 강등 (`now` 주입 가능) |
| `HubViewModel.kt` | Room + DataStore 온보딩 + 최근 사용 + 실행 로그를 `HubUiState`로 combine |
| `HubScreen.kt` | WindowSizeClass로 커버/메인 분기, KPI, 앱 카드, 최근 사용, 실행 로그, 타임라인, 30초 ticker |
| `CoverCompactLayout.kt` | 커버 2x2 그리드 |
| `EventTimeline.kt` | 타임라인 행 |
| `OnboardingScreen.kt` / `OnboardingPreferences.kt` | 3단계 권한 온보딩(알림 접근 → 사용 기록 → 배터리 예외). 단계 기록을 DataStore 트랜잭션 안에서 계산 |
| `NotificationsAccess.kt` / `UsageRepository.kt` / `BatteryOptimizationHelper.kt` | 시스템 권한 확인·설정 화면 이동, UsageStatsManager 최근 사용 |
| `HubWidget.kt` / `WidgetRefreshWorker.kt` | Glance 위젯(4앱 상태) + WorkManager 15분 주기 재계산 |
| `Theme.kt` / `HubTime.kt` / `MainActivity.kt` | 네온 다크 M3 테마, 시각 표기, 진입점 |
| `app/src/test/**` | StatusInference 11건, NotificationClassifier 8건, OnboardingState 6건 |

## 3. 이미 확인된 사실 (여기서 다시 지적하지 않아도 됨)

- Gradle Wrapper 8.9, `gradle.properties`(useAndroidX), 버전 카탈로그, Kotlin 2.0 Compose
  컴파일러 플러그인 적용 → **빌드 성공**
- 매니페스트 `<queries>`(4개 패키지 + 4개 스킴) → Android 11+ 패키지 가시성 대응
- Glance `dp` import, Material3 `@OptIn`, 위젯 단일 쿼리 → 컴파일 오류 해결됨
- `./gradlew :app:lintDebug` 결과: **오류 0**, 경고만 남음
  (GradleDependency 39 = 최신 버전 안내, KaptUsageInsteadOfKsp 1, BatteryLife 1, UnusedResources 1, MissingApplicationIcon은 아이콘 추가로 해소)

## 4. 리뷰에서 답을 받고 싶은 것 (우선순위 순)

1. **알림 문구 분류 규칙**: 지금은 "완료 > 승인 > 진행" 우선순위입니다. "승인이
   완료되었습니다"는 완료로 처리되지만, "완료하려면 승인이 필요합니다"는 잘못 완료가
   됩니다. 한국어 AI 앱 알림 문구를 더 정확히 나누는 규칙(부정어·문장 위치·패턴)과
   그 규칙을 테스트로 고정하는 방법을 제안해 주세요.
2. **상태 유지 시간**: `done`과 `blocked`에 같은 30분 만료를 쓰고 있습니다. 종류별로
   만료 시간을 달리해야 하는지, `blocked`는 사용자가 앱을 열 때까지 유지해야 하는지.
3. **위젯 갱신 전략**: 지금은 (a) 이벤트 저장 시 즉시, (b) WorkManager 15분 주기로
   `updateAll`입니다. `updatePeriodMillis`와 WorkManager를 둘 다 쓰지 않는 판단이
   맞는지, 배터리·원격 프로세스 비용 관점에서 더 나은 조합이 있는지.
4. **Glance 위젯에서 앱별 클릭 동작**: 지금은 위젯 전체가 앱 실행입니다. 앱별 행을
   각각 눌러 해당 앱 딥링크로 보내려면 `ActionParameters` + `actionStartActivity`를
   어떻게 구성해야 하나요(1.1.1 기준).
5. **삼성 One UI 예외 처리**: 폴드의 절전·백그라운드 제한으로 NotificationListener가
   끊기는 실제 사례와 대응(Settings 이동, Foreground Service 필요 여부, `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`의 Play 정책 리스크).
6. **폴드 화면 분기**: `calculateWindowSizeClass`(Compact↔Expanded)로 커버/메인을
   나눴습니다. 폴드 접힘·펼침 전환에서 리컴포지션·상태 유지에 문제가 없는지, 힌지
   각도(`WindowLayoutInfo`)까지 봐야 하는지.
7. **UsageStatsManager**: `unsafeCheckOpNoThrow` + 최근 7일 `queryUsageStats` 방식이
   최신 API에서도 유효한지, 권한 거부 시 UX를 지금처럼 "칸만 숨김"으로 두는 게 맞는지.
8. **Room 운영**: `kapt` → **KSP(2.0.21-1.0.28)** 로 옮겨 빌드·테스트를 통과한 상태입니다.
   Room 2.6.1을 유지해도 되는지, 2.7+로 올릴 때의 이득과 위험, `exportSchema = false`
   상태에서 스키마 마이그레이션을 준비하는 방법을 봐 주세요.
9. **테스트 보강**: 지금 25건은 순수 로직만 덮습니다. DAO(Room in-memory), ViewModel
   (coroutines-test), Glance 위젯 스냅샷 테스트를 추가할 때의 최소 구성과 우선순위.
10. **개인정보·정책**: 알림 원문 대신 180자 근거 문구만 저장하는 현재 방식이
    Play 데이터 보안 신고와 한국 개인정보보호법 관점에서 충분한지, README에 더
    명시해야 할 항목.

## 5. 답변 형식 요청

각 항목마다 **(1) 결론 → (2) 이유 → (3) 바로 반영할 코드 diff 또는 파일 단위 코드**
순서로 주세요. 코드는 현재 파일 구조(패키지 `com.herdr.aihub`)를 유지해야 하며,
컴파일 가능한 완전한 형태로 주시면 제가 로컬에서 빌드·테스트로 검증하겠습니다.
