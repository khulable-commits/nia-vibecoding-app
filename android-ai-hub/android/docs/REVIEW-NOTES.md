# 자체 코드 리뷰 노트 — 폴드 AI 허브 (android/)

> **2026-12-15 갱신**: 이 문서를 쓴 직후 모두의AI(`vibe.aitestbed.kr`) 로그인에 성공해 실제 리뷰를 받았습니다.
> 리뷰 답변과 반영 내역은 `docs/REVIEW-RESPONSE.md`에 정리했고, 아래 자체 노트는 그 전에 로컬에서 내린 판단 기록으로 남깁니다.

## 왜 이 문서가 있나

2026-12-15, 모두의AI(`vibe.aitestbed.kr`) 코드 리뷰를 진행하려 했으나 **정부 통합로그인(Any-ID) 간편인증이
서버 오류로 실패**해 세션을 만들지 못했습니다. 확인된 실패 3종:

1. 인증 요청 60~120초 후 자체 오류 — "간편인증에 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
2. 승인 후 [인증 완료] 클릭 — "서명되지 않았습니다. 휴대폰에서 인증 메시지를 확인 후 인증을 진행해 주세요."
3. 오래된 팝업에서 클릭 — "토큰 유효 시간 만료"

같은 방식(네이버 간편인증, 동일 인적사항)이 2026-12-14에는 성공했으므로 계정 문제가 아니라
당일 연동 상태 문제로 판단합니다. 우회로인 `민간ID → 네이버 아이디 로그인`은 네이버 캡차
("영수증 이미지 판독")로 막혀 진행하지 않았습니다(봇 검사는 대신 풀지 않는 원칙).

그래서 `docs/REVIEW-REQUEST.md`(모두의AI에 붙여 넣을 리뷰 요청서)를 준비해 두고,
로그인이 복구되면 그대로 이어서 진행할 수 있게 했습니다. 이 문서는 그 사이에 **같은 질문 10개에
대해 로컬에서 내린 결론과 실제 반영 내용**을 기록한 것입니다.

## 검증 현황 (2026-12-15)

| 항목 | 결과 |
|---|---|
| `./gradlew :app:assembleDebug` | 성공 · `app-debug.apk` 약 29MB |
| `./gradlew :app:testDebugUnitTest` | **31건 전부 통과** |
| `./gradlew :app:lintDebug` | 오류 0 (경고: 최신 버전 안내, BatteryLife, UnusedResources) |
| 환경 | JDK 17.0.21 · Android SDK 35 / build-tools 35.0.0 · AGP 8.7.3 · Kotlin 2.0.21 · Gradle 8.9 |

## 질문 10개에 대한 결론

### 1. 알림 문구 분류 — 부분 반영
"완료 > 승인 > 진행" 순서는 유지하되, **완료가 조건·부정 표현으로 쓰인 경우를 걸러내는 가드**를
추가했습니다(`doneConditionalMarkers`: 완료하려면 / 완료해야 / 완료되지 않 / 완료 못 / 완료 전).
- "승인이 완료되었습니다" → `done`
- "승인을 완료하려면 대화를 확인하세요" → `blocked`
- "작업이 완료되지 않아 진행 중입니다" → `working`

남은 권고: 앱별로 문구가 다르므로 `HubApps`에 앱별 마커 집합을 두고, 패키지별 규칙을 적용하는
구조가 다음 단계입니다(현재는 공통 규칙). 테스트는 `NotificationClassifierTest` 9건으로 고정.

### 2. 상태 유지 시간 — 현행 유지(30분 단일)
`blocked`와 `done`에 같은 30분 만료를 쓰고 있습니다. 제품 사양이 "30분 무갱신이면 미확인"이므로
유지했습니다. 다만 실제 사용에서는 **`blocked`는 사용자가 앱을 열 때까지 유지**하는 편이 자연스럽고,
`done`은 30분이면 충분합니다. 다음 버전에서 `staleMsFor(type)`로 종류별 TTL을 두는 것을 권합니다
(`StatusInference.isStale`만 고치면 되고 테스트도 그대로 확장 가능).

### 3. 위젯 갱신 전략 — 반영
`updatePeriodMillis`는 최소 30분이고 삼성 단말에서 지연·누락이 잦아 쓰지 않습니다.
**이벤트 저장 직후 즉시 갱신 + WorkManager 15분 주기 재계산**만 사용합니다(현재 구현).
주기 작업은 `ExistingPeriodicWorkPolicy.KEEP`로 중복 예약을 막았습니다.

### 4. Glance 위젯의 앱별 클릭 — 설계만 제시
Glance 1.1.1의 `actionStartActivity`는 `Intent`를 인자로 받습니다(리플렉션 오버로드 없음).
앱별 클릭을 만들려면 `ActionParameters.Key<String>`에 패키지를 담아 위젯마다 `Intent`를 만들고,
`GlanceAppWidget` 쪽에서 `actionRunCallback` 또는 트램폴린 Activity로 받아 처리하는 구조가 필요합니다.
위젯 전체를 앱 실행으로 두는 현재 방식이 가장 단순하고, 앱별 클릭은 트램폴린 Activity 추가가
필요하므로 다음 단계로 남겼습니다(무리하게 넣으면 원격 프로세스에서 인텐트 제약에 걸립니다).

### 5. 삼성 One UI — 반영 + 권고
- `NotificationListenerService`는 시스템이 바인딩하는 서비스라 Foreground Service가 필요 없습니다.
  다만 Doze·절전 예외에서 알림 전달이 지연될 수 있어 배터리 예외 안내를 넣었습니다.
- Play 정책상 `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`는 "직접 요청"이 심사에서 문제될 수 있어,
  배포 버전에서는 `ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`(목록 화면)로 바꾸는 것이 안전합니다.
  현재는 개인용 사이드로드 전제로 직접 요청을 사용합니다.

### 6. 폴드 화면 분기 — 반영
`calculateWindowSizeClass(activity)`의 `widthSizeClass`(Compact/Medium/Expanded)로
커버 2x2 / 메인 2열을 나눴습니다. 접힘·펼침 전환은 Activity 재생성 없이 리컴포지션으로 처리되고
상태는 ViewModel·DataStore에 있어 유지됩니다. 힌지 각도(`WindowLayoutInfo`)는 태블릿형 거치
자세를 지원할 때만 필요하므로 넣지 않았습니다.

### 7. UsageStatsManager — 반영, 개선 여지
`AppOpsManager.unsafeCheckOpNoThrow`로 권한을 확인하고 최근 7일 `queryUsageStats`를 **한 번** 호출해
앱별 `lastTimeUsed` 최댓값을 씁니다(이전에는 앱마다 4회 호출). 권한 거부 시 '최근 사용' 칸만 숨깁니다.
더 정확한 "방금 전 사용"이 필요하면 `queryEvents`로 `ACTIVITY_RESUMED`를 보는 방식이 있으나,
호출 비용이 커서 현재 요구(최근 사용 시각)에는 과합니다.

### 8. Room 운영 — 반영
`kapt` → **KSP 2.0.21-1.0.28** 로 이전해 "Kotlin 2.0 미지원 → 1.9 폴백" 경고를 없앴습니다.
Room 2.6.1로도 KSP에서 정상 동작합니다(빌드·테스트 확인). `exportSchema = true` + `room.schemaLocation`을
켜서 `app/schemas/com.herdr.aihub.HubDatabase/1.json`을 저장소에 커밋했습니다. 이후 버전을 올릴 때는
스키마 diff로 `Migration`을 작성하면 됩니다. Room 2.7+로의 업그레이드는 KSP2 대응·성능 이점이 있지만
현재 요구에는 이득이 크지 않아 보류했습니다.

### 9. 테스트 보강 — 부분 반영
지금 31건은 순수 로직(상태 추론·문구 분류·단계 계산·시각 표기)만 덮습니다. 우선순위 권고:
1. **DAO 테스트** — `Room.inMemoryDatabaseBuilder` + `runTest`로 dedupeKey 중복 무시, `latestPerPackage()`,
   `pruneBefore` 검증(계측 없이 Robolectric 또는 androidTest).
2. **ViewModel 테스트** — `kotlinx-coroutines-test` + Turbine으로 `uiState` 결합·`launch()` 로그 누적 검증.
3. **Glance 위젯** — `glance-appwidget-testing` 스크린샷 테스트(원격 뷰 렌더 검증).
4. **알림 문구 회귀** — 실제 앱에서 수집한 문구 샘플을 테스트 픽스처로 고정.

### 10. 개인정보·정책 — 반영 + 고지 필요
- 알림 원문을 저장하지 않고 (종류, 시각, 180자 근거, 중복 키)만 저장, 7일 뒤 자동 삭제.
- 화이트리스트 밖 알림은 원문을 읽지 않고 폐기.
- 배포 시 Play 데이터 보안에서 "앱 활동 → 알림 내용"은 **수집하지 않음**으로 신고하되,
  근거 문구에 대화 일부가 담길 수 있음을 개인정보 처리방침에 명시해야 합니다.
- 알림 접근 권한의 목적(상태 표시)과 배터리 예외 안내를 첫 실행 온보딩에서 고지합니다.

## 이번에 함께 고친 것 (요약)

- 빌드 성립: `gradle.properties`, Wrapper 8.9, 버전 카탈로그, Kotlin 2.0 Compose 플러그인, `settings.gradle.kts` import
- 컴파일 오류: Glance `dp` import, Material3 실험 API OptIn, 위젯 쿼리 단일화
- 동작 결함: 매니페스트 `<queries>`(패키지 가시성), 런처 폴백·결과 로그, 온보딩 단계 원자 기록
- 기능 완성: WorkManager 주기 갱신, UsageStats 실제 구현, WindowSizeClass 폴드 분기, ongoing·그룹요약 필터
- 품질: KSP, 스키마 내보내기, 인덱스·조회 상한, java.time, 런처 아이콘, 최소 권한, 31개 단위 테스트

## 남은 위험

- 실기기 검증 미실시(에뮬레이터·실기기 없음). 권한 부여·삼성 절전 예외·딥링크 성공 여부는 폰에서 확인 필요.
- 앱별 패키지명·딥링크는 제공사 문서 기준 재확인 필요(`HubApps.kt` 한 곳).
- 알림 문구는 앱 업데이트로 변하므로 `NotificationClassifier` 마커 유지보수가 필요.
