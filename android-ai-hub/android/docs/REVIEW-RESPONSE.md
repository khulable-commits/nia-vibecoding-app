# 모두의AI 코드 리뷰 답변 정리 — 폴드 AI 허브 (android/)

> 2026-12-15, `vibe.aitestbed.kr` 로그인(네이버 간편인증) 후 새 프로젝트 채팅에서
> `docs/REVIEW-REQUEST.md`의 질문 10개에 대해 받은 답변을 항목별로 정리하고,
> **실제 코드에 반영한 것 / 보류한 것**을 구분해 기록했습니다.
> 같은 날 `./gradlew clean :app:assembleDebug`, `:app:testDebugUnitTest`(45건), `:app:lintDebug`(오류 0)로 재검증했습니다.

## 한눈에 보기

| # | 질문 | 모두의AI 결론 | 이 저장소 반영 |
|---|---|---|---|
| 1 | 알림 문구 분류 | 완료 단어가 조건·목적·부정·안내절에 있으면 DONE 후보에서 먼저 제외 | **반영** (정규식 가드 3종 + 회귀 테스트) |
| 1-b | (2차) 승인/오류 구분 | 승인·입력은 `BLOCKED(ACTION_REQUIRED)`, 실패·오류는 `BLOCKED(ERROR)`로 사유 분리 | **반영** (`BlockedReason`) |
| 2 | 상태 유지 시간 | 종류별 TTL: 완료·진행 30분, 승인 대기 6시간. 앱을 열면 승인 대기 하락 | **반영** (`staleMsFor`, `openedAt`) |
| 3 | 위젯 갱신 | `updatePeriodMillis=0` + 즉시 갱신은 20~30초 디바운스 + WorkManager 15분 | **반영** (`WidgetRefreshScheduler`) |
| 4 | Glance 앱별 클릭 | `ActionParameters` + 중계 Activity(`WidgetLaunchActivity`) | **반영** (1.1.1 실제 API + 패키지 URI로 PendingIntent 분리) |
| 5 | 삼성 One UI | FGS 추가 금지, `onListenerDisconnected`에서 `requestRebind()`, 배터리 예외 직접 요청 금지 | **반영** (권한·인텐트 교체) |
| 6 | 폴드 화면 분기 | WindowSizeClass 유지, 상태는 ViewModel/`rememberSaveable`, 힌지 각도는 테이블톱일 때만 | **부분 반영** (상태는 ViewModel 유지, SaveableStateHolder는 보류) |
| 7 | UsageStatsManager | `unsafeCheckOpNoThrow` + `queryUsageStats` 유효. 결과는 방어적으로, 재구성마다 호출 금지 | **현행 유지 + 문서화** |
| 8 | Room·KSP | Room 2.6.1 유지 합리적. 2.7+ 이득은 유지보수성, 2.8+는 minSdk 23 | **현행 유지 + 문서화** |
| 9 | 테스트 보강 | DAO in-memory → ViewModel → Glance 순. 순수 로직부터 | **부분 반영** (순수 로직 42건, Robolectric/Glance는 보류) |
| 10 | 개인정보·정책 | 180자·7일·화이트리스트만으로는 부족. 마스킹·즉시 삭제·고지문 필요 | **반영** (`NotificationPrivacyFilter`, 전체 삭제, 고지문) |

## 1. 알림 문구 분류

**결론**: "완료 > 승인 > 진행" 우선순위는 유지하되, **완료 단어가 조건절·목적절·부정절에 있으면 DONE 후보에서 먼저 제외**한다.
특히 `완료하려면`, `완료하기 위해`, `완료 후`, `완료할 수`, `완료되지 않`, `완료 실패`, `완료 여부`는 완료가 아니다.

**이유**: 알림 문구는 명령형·안내형이 많아 키워드 존재만 보면 미래 조건을 과거 완료로 오인한다. 잘못된 `DONE`이 신뢰를 가장 크게 훼손하므로 모호하면 `WORKING`/`UNKNOWN`으로 보수적으로 떨어뜨린다.

**반영**: `NotificationClassifier`에 `doneNegationPattern`·`doneConditionPattern`·`doneMetaPattern`을 넣고 `containsAny(doneMarkers) && !isNonTerminalDone()`로 판정. `NotificationClassifierTest`에 12건(조건·부정·안내 회귀 3건 추가).

> 모두의AI 예시 코드는 승인 문구를 `WORKING`으로 매핑했지만, 이 앱의 1순위 표시는 '승인 대기'이므로 `BLOCKED` 의미를 유지했습니다(후속 질의로 확인).

## 2. 상태 유지 시간

**결론**: 완료/승인 대기에 같은 30분 TTL은 권장하지 않는다. 권장 기본값은 완료 30분, 작업 중 30분, **승인 대기 6시간**. 승인 대기를 "앱을 열 때까지 무기한" 유지하는 것도 권장하지 않으며, 앱을 열면 즉시 미확인으로 낮추고 아니면 6시간 뒤 만료시키는 조합이 현실적이다.

**이유**: 완료는 최신 이벤트 표시 성격이라 짧아도 되지만, 승인 대기는 사용자가 조치를 놓치면 안 된다. 다만 "앱을 열었음"은 "해결됨"의 확정이 아니므로 신뢰도를 낮추는 약한 신호로 다룬다.

**반영**:
- `StatusInference.staleMsFor(type)` — `BLOCKED` 6시간, 나머지 30분
- `infer(event, now, openedAt)` — 이벤트보다 나중에 허브에서 그 앱을 열었으면 `BLOCKED → UNKNOWN(신뢰도 낮음)`
- 열람 시각은 `LaunchOpenStore`(DataStore)에 패키지별로 저장해 **화면과 위젯이 같은 판단**을 하도록 했습니다.

## 3. 위젯 갱신

**결론**: `updatePeriodMillis`와 WorkManager를 함께 쓰지 않는 판단이 맞다. 조합은 ① 이벤트 저장 직후 **디바운스된 즉시 갱신**, ② WorkManager 15분 주기, ③ `updatePeriodMillis = 0`.

**이유**: 시스템 위젯 문서상 `updatePeriodMillis`는 30분 미만을 지원하지 않고, 위젯 전체 갱신은 비용이 있어 이벤트마다 `updateAll()` 하는 것은 낭비다. WorkManager 15분 주기는 정시 실행 보장이 아니라 배터리·대기 제한의 영향을 받으므로 복구 경로로만 둔다.

**반영**: `WidgetRefreshScheduler.requestDebouncedRefresh()`(20초 지연, `ExistingWorkPolicy.REPLACE`)를 `NotificationListener`에서 호출하고, `updatePeriodMillis="0"` 유지.

## 4. Glance 위젯의 앱별 클릭

**결론**: `ActionParameters`로 패키지명을 넘기고 내부 **중계 Activity**를 여는 구성이 가장 안전하다. 위젯에서 외부 앱 인텐트를 직접 만들지 말고 중계 Activity에서 화이트리스트 검증 후 `LauncherRepository`를 호출한다.

**이유**: Glance 클릭은 원격 프로세스의 `PendingIntent`로 동작해 액션 생성 시 대상이 확정된다. Android 12+에서는 서비스·리시버를 거쳐 Activity를 여는 trampoline이 제한되므로 `actionStartActivity`로 내부 Activity를 직접 여는 편이 적합하다.

**반영(실측 보정)**: Glance **1.1.1 AAR 바이트코드 확인 결과** reified `actionStartActivity<T>(parameters)` 오버로드는 없고 `actionStartActivity(intent, parameters)`만 있어, Intent + `actionParametersOf(...)`로 액션을 만들고 `WidgetLaunchActivity`(`exported=false`, 투명 테마)에서 `intent.getStringExtra("hub.package_name")`으로 읽습니다.

## 5. 삼성 One UI 절전·백그라운드 제한

**결론**: Foreground Service를 추가하지 말 것. 대신 ① `onListenerDisconnected()`에서 `requestRebind()` 재시도, ② 설정 화면에 알림 접근·배터리 제한 안내 제공, ③ `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`는 기본 흐름에서 요청하지 않기.

**이유**: 삼성은 사용 패턴에 따라 앱을 절전·초절전으로 옮기고 초절전 앱은 사용자가 열기 전까지 백그라운드 활동을 못 한다. 절전 상태에서는 Job·Alarm·FGS에도 제한이 걸려 FGS가 근본 해결이 아니다. 배터리 예외 직접 요청은 Play 심사 리스크가 있다.

**반영**: 리스너에 5초 지연 `requestRebind()`, `BatteryOptimizationHelper`를 `ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`로 교체, 매니페스트에서 `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` 권한 제거.

## 6. 폴드 화면 분기

**결론**: `calculateWindowSizeClass`로 Compact/Expanded를 나누는 것은 맞다. 다만 서로 다른 Composable 트리로 갈라지면 `remember` 상태는 사라질 수 있으니, 데이터 상태는 ViewModel, 탭·스크롤·선택 상태는 `rememberSaveable`, 공통 상태는 상위로 hoist. **힌지 각도는 "커버/메인" 구분만 필요하면 볼 필요가 없고**, 테이블톱·힌지 회피 레이아웃을 만들 때만 `WindowLayoutInfo`/`FoldingFeature`를 본다.

**반영**: 현재 화면은 모든 표시 상태가 `HubUiState`(ViewModel)에서 오고 레이아웃 분기 안에 기억해야 할 로컬 상태가 없어 동작 변화가 없습니다. `rememberSaveableStateHolder`와 `FoldingFeature`는 테이블톱 레이아웃을 넣을 때 추가하는 것으로 보류(README '알려진 한계'에 기록).

## 7. UsageStatsManager

**결론**: `unsafeCheckOpNoThrow` + 최근 7일 `queryUsageStats` 조합은 현재도 유효하다. 단 ① AppOps 확인은 힌트용, ② 조회 결과의 빈 목록도 함께 방어, ③ 재구성마다 호출하지 말고 Repository + IO 디스패처에서 캐시, ④ 거부 시 "칸 완전 숨김"보다 설정에서 다시 켤 수 있는 선택형 카드를 권장.

**반영**: 단일 쿼리·`Dispatchers.IO`·`runCatching`은 이미 그 구조라 유지했고, 화면에는 권한이 없을 때 "탭해서 설정 열기" 안내가 남아 있습니다(선택형 카드 형태).

## 8. Room·KSP

**결론**: Room 2.6.1 유지가 합리적. 2.7+는 KSP2·Kotlin 코드 생성 기본화·Room Gradle Plugin 이득이 있지만 필수는 아니고, 2.8+는 minSdk 23 상향. `exportSchema = true`를 유지하고 스키마 JSON을 버전 관리하며 `MigrationTestHelper`로 검증.

**반영**: 버전 유지, `room.schemaLocation` + `app/schemas/` 커밋 유지. `androidTestImplementation(libs.androidx.room.testing)`은 계측 테스트를 넣을 때 추가 예정.

## 9. 테스트 보강

**결론**: 우선순위는 ① DAO in-memory(dedupeKey unique, `latestPerPackage()`, 7일 삭제) ② ViewModel + `coroutines-test` ③ Glance 테스트, 스크린샷 golden test는 마지막.

**반영**: 이번에는 **순수 로직 테스트를 31 → 45건**으로 늘렸습니다(분류 가드 4건, 상태 TTL·열람·사유 8건, 개인정보 마스킹 6건). Robolectric 기반 DAO 테스트와 Glance 단위 테스트는 새 의존성(robolectric, glance-testing)을 받아와야 해서 다음 단계로 남겼습니다 — 이 환경에서 의존성 다운로드·실행 검증까지 마친 뒤 넣는 편이 안전합니다.

## 10. 개인정보·정책

**결론**: "180자 근거 + 화이트리스트 + 7일"은 좋은 최소화지만 그 자체로 충분하지 않다. ① 권한 요청 전 목적·보유 기간 고지, ② 앱 내 수집 on/off·전체/앱별 삭제, ③ 로컬 DB 암호화 검토, ④ 외부 전송·백업 여부 명시, ⑤ README·처리방침·Play 데이터 보안 문구 일치, ⑥ 7일 삭제 실패 대비 앱 시작 시 정리, ⑦ 진단 로그·크래시 SDK에 근거 문구 유출 금지.

**반영**:
- `NotificationPrivacyFilter` — 전화번호·이메일·인증번호·주민등록번호·카드번호를 `[전화번호]` 등으로 가린 뒤 180자 제한 → 저장 경로에서 강제
- `AppEventDao.deleteAll()/deleteByPackageName()/count()`, 화면 '수집 데이터'에서 **수집 데이터 모두 삭제**
- README에 개인정보 처리 고지문(수집 대상·목적·범위·위치·보유 기간·제어·백업·Play 신고 기준) 추가
- 로컬 DB 암호화(SQLCipher)와 백업 제외(`allowBackup`)는 배포 전 결정 사항으로 남김

## 후속 질의 (같은 날 2차) — 실측 차이 3가지 확인

1. **ActionParameters가 인텐트 extra로 전달되는가** —
   **결론**: 맞다. `actionStartActivity(intent, parameters)`에 넘긴 `ActionParameters`는 대상 Activity를 여는 인텐트의 extras로 들어가므로 `intent.getStringExtra("hub.package_name")`으로 읽는 방식이 맞다.
   **보강 권고**: 행마다 `Intent.data`(패키지 URI)를 넣어 PendingIntent를 고유하게 만들고, extra가 비어 있는 런처 환경을 대비해 `intent.data.lastPathSegment`를 fallback으로 읽으라. Activity에는 `noHistory`, `excludeFromRecents`도 붙이라.
   **반영**: `WidgetLaunchActivity` 인텐트에 `setAction(...)` + `setData(fold-ai-hub://widget/<패키지>)`를 넣고 extra 우선·URI fallback으로 읽도록 바꿨습니다. 매니페스트에 `noHistory`, `excludeFromRecents="true"` 추가.

2. **승인·입력 요청을 BLOCKED로 두는 규칙** —
   **결론**: 이 앱 목적(승인 대기 우선 표시)에는 `BLOCKED`가 더 적합하다. 다만 `BLOCKED` 안에 **ACTION_REQUIRED(승인·입력·확인)** 와 **ERROR(실패·오류·차단)** 가 섞이는 점이 위험하다. 승인을 `WORKING`으로 두면 사용자가 "잘 진행 중"으로 오해해 직접 눌러야 할 승인을 놓친다. 상태는 `BLOCKED` 하나로 두되 `blockedReason`을 보조 정보로 두고 UI 문구·TTL만 다르게 하라(ACTION_REQUIRED 6시간, ERROR 2시간).
   **반영**: `BlockedReason`(ACTION_REQUIRED/ERROR/NONE)을 추가하고, 저장된 근거 문구에서 사유를 계산해 TTL을 나눴습니다(`ERROR_STALE_MS` 2시간). "앱을 열었음"으로 미확인 하락은 **ACTION_REQUIRED에만** 적용하고 ERROR는 유지합니다.

3. **열람 시각 영속화: DataStore vs Room** —
   **결론**: DataStore도 동작하지만, 이벤트·상태·열람 시각을 한 데이터 원본에서 다루는 **Room 테이블(`app_open_marks`)** 이 더 낫다. 단 별도 `android:process`를 쓰지 않는 구조라면(위젯 공급자도 앱 프로세스에서 동작) DataStore 멀티프로세스 구성이 필수는 아니다.
   **판단**: 이 앱은 별도 프로세스를 선언하지 않아 DataStore(`LaunchOpenStore`)를 유지했습니다. 대신 "Room으로 옮기는 편이 낫다"는 권고와 그 이유를 여기에 남겨 두고, 앱별 수집 on/off·열람 횟수 같은 데이터가 늘어나는 시점에 `app_open_marks` 테이블 + `MIGRATION_1_2`로 옮기는 것을 다음 작업으로 잡았습니다.

## 리뷰에서 함께 지적된 운영 항목

- **lint**: `abortOnError = false`는 오류가 있어도 빌드가 통과한다는 뜻이므로 `true`로 바꿔 CI에서 막히게 했습니다(현재 오류 0).
- **위젯 본문 분리**: `HubWidgetContent`를 별도 컴포저블로 빼서 이후 Glance 단위 테스트에서 그대로 재사용할 수 있게 했습니다.

## 참고

- 리뷰 답변 원문은 모두의AI 프로젝트 채팅에 남아 있습니다(프로젝트: 새 프로젝트 · 2026-12-15). 이 문서는 그 요약·반영 기록입니다.
- 1차 빌드 비용은 783P(잔여 13,880P)였습니다.
