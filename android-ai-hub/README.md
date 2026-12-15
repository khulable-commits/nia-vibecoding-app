# 폴드 AI 허브 (Fold AI Hub) — 갤럭시 폴드용 Android AI Hub

폰에 설치된 AI 앱(피클·뮤즈·클로드·제미나이)의 알림을 수집해 **작업 중 / 승인 대기 / 완료 / 미확인** 상태를 폴드 한 화면에서 보여 주는 "모바일 herdr"입니다.

NIA 모두의 AI 실험실 「모두의 AI 바이브코딩 V1.2」(품질 우선 · 네온 다크)에서 생성했고, 2026-12-14 모두의AI(GPT-6.2 Astra)가 제안한 아키텍처 답변을 지시서에 그대로 반영했습니다.

## 이 프로젝트가 담은 두 가지 산출물

| 위치 | 내용 |
|---|---|
| `src/`, `index.html`, `backend/` | 폴드 화면을 재현한 **인터랙티브 시뮬레이터**(React + TypeScript + Vite, FastAPI + SQLite). 웹에서는 안드로이드 권한을 쓸 수 없으므로 화면·상태 추론·딥링크 흐름을 시뮬레이션으로 완성했습니다. |
| `android/` | **실제 Android Kotlin/Compose 구현 소스**. Gradle(Kotlin DSL) 구조, `NotificationListenerService`, Room, DataStore 온보딩, Glance 위젯, WorkManager 주기 갱신, UsageStats 최근 사용, WindowSizeClass 폴드 분기, 딥링크 런처, Compose 화면, README(권한·adb 테스트·딥링크 표)까지 포함합니다. **2026-12-15 로컬에서 JDK 17 + Android SDK 35 + AGP 8.7.3 + Kotlin 2.0.21로 `assembleDebug`, 단위 테스트 45건, lint 오류 0을 확인**했습니다. 같은 날 모두의AI 코드 리뷰(10개 항목)를 반영했습니다 — `android/docs/REVIEW-RESPONSE.md`. 실기 배포 전 각 앱의 최신 패키지명·딥링크는 `HubApps.kt` 한 곳에서 재검증하세요. |

## 설계 요약 (모두의AI 답변 반영)

1. **알림 수집** — `NotificationListenerService`를 `BIND_NOTIFICATION_LISTENER_SERVICE`로 선언하고 화이트리스트 패키지만 처리, 나머지는 즉시 폐기. 알림을 `(이벤트 종류, 감지 시각, 근거 문구, dedupe key)`로 정규화해 Room에 최소 메타데이터만 저장.
2. **선택 권한 분리** — `UsageStatsManager`(최근 사용)는 별도 선택 권한. 거부되면 '최근 사용' 칸만 숨기고 나머지는 정상 동작.
3. **상태 추론** — `blocked`(승인·입력 대기), `done`(완료·응답 도착), `working`(진행 알림이 있을 때만), 그 외 `unknown`(상태 미확인). 신뢰도(높음/보통/낮음/미확인)를 함께 표시하고 30분 무갱신이면 `unknown`으로 강등.
4. **런처** — 카드 탭 시 공식 딥링크, 실패하면 `ACTION_MAIN` 런치 인텐트로 전환. 시도 결과는 타임라인에 남김.
5. **삼성 One UI** — 배터리 최적화 예외(`ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`) 안내와 Play 정책·알림 문구 변경 주의사항.

## 화면 구성 (웹 시뮬레이터)

- **폴드 프레임**: 커버 6.2"(1열 컴팩트) ↔ 메인 7.6"(2열 그리드) 전환 토글과 접기 애니메이션
- **오늘의 작업 흐름**: 대기 / 진행 / 완료 / 미확인 KPI와 앱 카드(아이콘·상태 배지·마지막 이벤트 시각·신뢰도)
- **상태 추론 시뮬레이션**: 대상 앱 선택 후 `승인 대기 알림 도착` · `완료 알림 도착` · `진행 알림 도착` · `30분 경과`
- **딥링크 런처 테스트**: 현재 대상 앱의 딥링크 URL, 새 창 실행 시도 결과, 최근 실행 로그
- **이벤트 타임라인**: 앱별 필터, 최신/과거순 정렬, 이벤트 종류·근거 문구·dedupe 키
- **권한 온보딩 3단계**: 알림 접근(필수) → 사용 기록(선택) → 배터리 최적화 예외, 거부 시 기능 차이 반영
- **위젯 미리보기**: 커버 2×2(상위 4개 앱 상태) / 메인 4×2
- 마지막 상태는 localStorage + 백엔드 SQLite에 저장되어 새로고침해도 유지

## 실행

```bash
npm install
npm run dev          # 웹 시뮬레이터
python backend/main.py   # 선택: 상태 저장용 FastAPI + SQLite
```

Android 소스는 `android/README.md`를 참고하세요(권한 설정, `adb shell cmd notification allow_listener`, 딥링크 표).

## 스크린샷

- `../docs/screenshots/android-ai-hub-main.png` — 메인 화면
- `../docs/screenshots/android-ai-hub-cover.png` — 커버 화면
- `../docs/screenshots/android-ai-hub-interaction.png` — 상태 시뮬레이션 + 딥링크 테스트

## 빌드 비용

| 날짜 | 작업 | 사용 포인트 | 잔여 |
|---|---|---|---|
| 2026-12-15 | 폴드 AI 허브 빌드 1회 (품질 우선) | 996P | 17,232P |
| 2026-12-15 | HubViewModel·Glance 위젯·온보딩 3단계 보강 수정 1회 | 712P | 16,520P |
| 2026-12-15 | AI 뽐내기 게시(익명, 게시글 4191) + 포인트 캡처 | 17P | 16,503P |
| 2026-12-15 | 모두의AI 코드 리뷰(질문 10개) 1턴 | 783P | 13,880P |

## Android 빌드 검증 기록 (2026-12-15)

- 환경: JDK 17(Temurin 17.0.21) + Android SDK platform 35 / build-tools 35.0.0 + AGP 8.7.3 + Kotlin 2.0.21 + Gradle 8.9
- `./gradlew :app:assembleDebug` → APK 생성(`app/build/outputs/apk/debug/app-debug.apk`)
- `./gradlew :app:testDebugUnitTest` → 45건 전부 통과
- `./gradlew :app:lintDebug` → 오류 0 (`abortOnError = true`로 CI 차단)
- Room 코드 생성은 KSP(2.0.21-1.0.28), 스키마는 `android/app/schemas/`에 커밋
- 모두의AI 리뷰 요청서: `android/docs/REVIEW-REQUEST.md`, 답변·반영 정리: `android/docs/REVIEW-RESPONSE.md`
