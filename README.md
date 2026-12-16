# NIA 모두의 AI 실험실 — 바이브코딩 앱 모음

한국지능정보사회진흥원(NIA) **모두의 AI 실험실**의 `모두의 AI 바이브코딩 V1.2`에서 프롬프트만으로 만든 웹앱들을 모아 둔 저장소입니다.
각 폴더가 앱 하나이며, 사이트의 `코드 다운로드`(ZIP)로 받은 원본 소스를 그대로 보관했습니다.

- 만든 곳: https://vibe.aitestbed.kr (MY-STUDIO > 바이브코딩 V1.2)
- 기간: 2026-12-14 ~
- 이벤트: 「바이브코딩 체험하고 아이폰 아이패드 받자」 (2026-12-09 ~ 12-23)

## 앱 목록

| 폴더 | 앱 이름 | 한 줄 설명 | 빌드 프리셋 |
|---|---|---|---|
| [`magamcheck/`](magamcheck/) | 마감체크 | 공공기관·브랜드 경품 이벤트를 마감 임박순으로 정리해 주는 응모 관리 대시보드 | 품질 우선 |
| [`ai-hub-moa/`](ai-hub-moa/) | 오빗(Orbit) | 피클·클로드·제미나이·ChatGPT 등 7개 AI를 카드로 모아 프롬프트 하나로 옮겨 주는 모바일 다크모드 AI 런처 | 품질 우선 |
| [`harugyeol/`](harugyeol/) | 하루결 | 한 줄 회고와 6가지 감정을 기록하면 규칙 기반 코멘트와 감정 통계를 보여 주는 다이어리 | 품질 우선 |
| [`android-ai-hub/`](android-ai-hub/) | 폴드 AI 허브 | 폰 속 AI 앱(피클·뮤즈·클로드·제미나이)의 알림을 모아 작업 중/승인 대기/완료/미확인을 폴드 한 화면에 보여 주는 모바일 herdr (+ `android/`에 실제 Kotlin/Compose 소스) | 품질 우선 |
| [`xml-lint/`](xml-lint/) | XML 설정 검사기 | XML 설정 파일의 문법 오류·중복 키·의심 속성을 잡아 주고 속성 정렬까지 포맷해 주는 터미널 스타일 린터 | 품질 우선 |
| [`commute-dashboard/`](commute-dashboard/) | 출근길 대시보드 | 서울역–판교역 출근길의 다음 열차 카운트다운·막차·시간표·두 지역 날씨·준비물·환승 흐름을 한 화면에 모은 모바일 퍼스트 위젯 | 품질 우선 |
| [`subwatch/`](subwatch/) | SubWatch | 월간·연간 환산 지출, D-day 배지, 카테고리 SVG 도넛 차트, 해지 예정 토글로 구독·정기결제를 관리하는 가상 데이터 기반 대시보드 | 품질 우선 |
| [`json-lens/`](json-lens/) | JsonLens | 두 JSON을 좌우 패널에서 포매팅·압축·키 정렬하고, JSON Path 탐색과 추가/삭제/변경 하이라이트 Diff까지 처리하는 순수 구현 개발자 도구 | 품질 우선 |

## magamcheck — 마감체크

경품 이벤트를 등록해 두면 D-day 배지와 함께 마감 임박순으로 정렬해 주고, 오늘 마감·이번 주 마감·진행 중·당첨 건수를 요약 카드로 보여 줍니다.
카드에서 응모함·당첨·미당첨 상태를 바로 바꿀 수 있고, 제목 검색·상태 필터·남은 기간 필터·정렬을 지원합니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) 백엔드 + SQLite
- 실행: `cd magamcheck && npm install && npm run dev` (백엔드는 `backend/main.py`)
- 주요 파일: `src/components/events/EventBoard.tsx`, `EventCard.tsx`, `EventDialogs.tsx`, `src/lib/events.ts`
- 스크린샷: `docs/screenshots/magamcheck.png`

## ai-hub-moa — 오빗(Orbit) AI 워크스페이스

여러 AI 서비스를 런처처럼 한 화면에 모은 모바일 허브입니다. 위쪽 프롬프트 콘솔에 질문을 한 번 쓰고 AI 카드를 누르면 클립보드로 복사되면서 해당 서비스가 새 탭으로 열립니다.
카드 추가·수정·삭제, 즐겨찾기 상단 고정, 카테고리 필터, 사용 횟수 기반 `TOP 3` 순위, 최근 프롬프트 5개 재사용을 지원합니다. 피클·뮤즈는 공식 주소가 확정되지 않아 사용자가 직접 주소를 설정하도록 두었습니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) 백엔드 + SQLite
- 실행: `cd ai-hub-moa && npm install && npm run dev` (백엔드는 `backend/main.py`)
- 주요 파일: `src/components/PromptConsole.tsx`, `src/components/Library.tsx`, `src/components/Activity.tsx`, `src/lib/useHub.ts`
- 스크린샷: `docs/screenshots/ai-hub-moa.png`

## harugyeol — 하루결 (한 줄 감정 다이어리)

하루 한 줄 회고와 감정 태그(기쁨·평온·지침·불안·짜증·뿌듯함)를 저장하면 서버의 규칙 기반 생성기가 짧은 코멘트와 위로를 만들어 줍니다. 월 이동 달력, 연속 기록일(스트릭), 7일·30일 감정 분포와 자주 쓴 단어 10개, 전체 기록 JSON 내보내기를 지원합니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) 백엔드 + SQLite
- 실행: `cd harugyeol && npm install && npm run dev` + `python backend/main.py`
- 주요 파일: `src/components/Diary.tsx`, `src/components/Stats.tsx`, `src/components/TrendChart.tsx`, `backend/diary_logic.py`
- 참고: 이 앱은 사이트 미리보기 서버가 기동되지 않아 **화면 캡처는 확보하지 못했고**, 코드(ZIP)와 빌드 산출물만 확보한 상태입니다. 로컬 실행으로 확인해야 합니다.

## android-ai-hub — 폴드 AI 허브 (갤럭시 폴드용 Android AI Hub)

2026-12-14 모두의AI(GPT-6.2 Astra)에게 물어본 아키텍처 답변을 그대로 지시서에 넣어 만든 앱입니다. Android 샌드박스 때문에 다른 앱의 내부 상태를 읽을 수 없다는 제약 아래에서, `NotificationListenerService`로 지정 패키지의 알림만 최소 메타데이터로 저장하고 `blocked`/`done`/`working`/`unknown` 상태로 추론해 폴드 커버·메인 화면과 위젯에 요약합니다.

이 프로젝트는 산출물이 둘입니다. 웹에서는 권한을 쓸 수 없으므로 **폴드 시뮬레이터**(커버↔메인 전환, 상태 시뮬레이션 버튼, 딥링크 런처 테스트, 이벤트 타임라인, 3단계 권한 온보딩, 위젯 미리보기)로 화면과 흐름을 완성했고, 같은 저장소의 `android/` 폴더에 **실제 Kotlin/Compose 소스**(Gradle 구조, NotificationListener, Room, DataStore 온보딩, Glance 위젯, 딥링크 런처, 배터리 예외 안내, README)를 함께 두었습니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) + SQLite · Android는 Kotlin/Compose + Room + DataStore + Glance
- 실행: `cd android-ai-hub && npm install && npm run dev`
- 주요 파일: `src/App.tsx`, `src/components/AppCard.tsx`, `src/components/Timeline.tsx`, `src/components/WidgetPreview.tsx`, `android/app/src/main/java/com/herdr/aihub/`(NotificationListener·StatusInference·HubViewModel·HubWidget·OnboardingPreferences)
- 스크린샷: `docs/screenshots/android-ai-hub-main.png`, `android-ai-hub-cover.png`, `android-ai-hub-interaction.png`
- 비고: AI 뽐내기 게시판에 익명 등록(게시글 4191, 관리자 검수 대기). 게시된 프로젝트는 사이트에서 수정·삭제 불가 상태가 됩니다.

## xml-lint — XML 설정 검사기 (XML·LINT)

사내 업무용 XML 설정을 붙여넣으면 문법 오류·중복 태그/`name` 속성·의심 속성을 즉시 잡아 주고, 들여쓰기와 속성 순서를 규칙대로 정리해 주는 개발자 도구입니다. 경고마다 줄·열·근거 스니펫·수정 제안을 보여 주고 해당 줄로 이동하며, 규칙은 패널에서 개별로 끄고 켤 수 있습니다. 포맷 전/후는 DIFF로 비교하고, 검사 이력은 FastAPI+SQLite(없으면 localStorage)에 남깁니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) + SQLite
- 실행: `cd xml-lint && npm install && npm run dev`
- 주요 파일: `src/App.tsx`, `src/lib/rules.ts`, `src/lib/rules.test.ts`, `backend/main.py`
- 스크린샷: `docs/screenshots/xml-lint-pass.png`, `xml-lint-problems.png`
- 비고: 첫 빌드 산출물이 작업 공간 소실로 흰 화면이 되어 수정 라운드에서 `src/App.tsx`를 복구했습니다. 최종 빌드는 검증을 통과했고 미리보기·포맷·경고 검출을 직접 확인했습니다. AI 뽐내기 게시판에 익명 등록(게시글 4192).

## commute-dashboard — 출근길 대시보드 (서울역–판교역 출근 위젯)

서울역에서 판교역으로 오가는 출퇴근용 모바일 퍼스트 대시보드입니다. 한국 시간 기준 1초 단위 **다음 열차·막차 카운트다운**(오늘 열차가 끝나면 다음 날 첫 열차로 자동 전환, 막차가 지나면 `오늘 막차 지남`), **출퇴근 보드**(출근/퇴근 탭, 신분당선·2호선·4호선·광역버스 필터, 혼잡 배지, 행 추가·편집·삭제), **서울·판교 날씨 카드**(기온·체감·강수·풍속·PM10, 기준 시각·출처 표기), **날씨·요일 규칙 준비물 체크리스트**(localStorage 날짜별 저장·진행률), **단계별 환승 가이드**, **SVG 노선 스키매틱**(외부 지도 타일 없음)을 담았습니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) + SQLite
- 실행: `cd commute-dashboard && npm install && npm run dev` (설정·시간표 저장은 `python backend/main.py`)
- 주요 파일: `src/App.tsx`, `src/components/Countdown.tsx`, `TimetableBoard.tsx`, `WeatherCards.tsx`, `Checklist.tsx`, `RouteGuide.tsx`, `RouteMap.tsx`, `src/data/timetable.ts`(출근·퇴근 12편씩 시드), `src/data/weather.ts`
- 비고: 첫 빌드가 지시서를 어기고 `react-leaflet` 타일 지도를 넣어 빈 박스가 되었고, 수정 라운드에서 의존성째 제거해 SVG 스키매틱으로 교체했습니다. 시간표는 참고용 시드이며 실제 운행과 일치하지 않습니다.

## subwatch — SubWatch (구독·정기결제 관리기)

구독 결제 주기가 월간·연간·주간으로 섞여 있어도 **월간 환산**과 **연간 환산**을 각각 계산해 이번 달 총 지출·연간 합계·결제 예정 금액을 요약 카드로 보여 줍니다. 각 구독에는 다음 결제일까지 남은 일수를 **D-day 배지**로 표시하고(7일 이내 강조, 3일 이내 경고), 무료체험 중인 구독은 `무료체험 D-n (종료 후 월 X원)`으로 따로 알립니다. 카테고리별 비중은 외부 라이브러리 없이 **순수 SVG 도넛 차트**로 그리고, 카드에서 **해지 예정** 토글을 바로 켜고 꿇 수 있으며 해지 예정 구독은 흐리게 `이번 결제 후 종료`로 표시합니다. 추가·수정 모달(입력 검증 포함), 임박순·금액순·이름순 정렬, 카테고리 필터, 다크/라이트 테마를 지원하고 모든 데이터는 localStorage와 FastAPI+SQLite에 저장됩니다. 모든 구독은 가상 샘플(비디오 스트리밍 A, 음악 스트리밍 B 등)입니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) + SQLite
- 실행: `cd subwatch && npm install && npm run dev` (서버 저장은 `python backend/main.py`)
- 주요 파일: `src/App.tsx`, `src/lib/subscriptions.ts`(월/연 환산·D-day 계산), `src/lib/storage.ts`, `src/components/Overview.tsx`, `Breakdown.tsx`, `SubscriptionList.tsx`, `SubscriptionModal.tsx`, `CardIllustration.tsx`, `tests/billing.test.mjs`
- 비고: 빌드 1회 4,470P(품질 우선). AI 뽐내기 게시판에 익명 등록했습니다.

## json-lens — JsonLens (JSON 포매터 & Diff 비교기)

두 JSON을 **A(원본)·B(비교 대상)** 좌우 패널에서 각각 포매팅(2칸·4칸·탭)·압축·중첩 키 정렬·복사·비우기할 수 있고, 입력 즉시 직접 구현한 파서가 오류 줄·열과 한국어 원인을 알려 줍니다. A 패널 위의 **JSON Path 입력창**($.users[0].name 같은 점·대괄호 표기)으로 경로를 찾아 경로·값·타입표로 보여 주고, 항목을 누르면 원문 위치로 이동합니다. **[비교하기]** (Ctrl/Cmd+Enter)로 추가(＋)·삭제(－)·변경(↔)을 색으로 구분하고, 경로 트리 탭과 평평한 경로 목록 탭, 건수 요약을 제공합니다. 사용자 목록·앱 설정·상품 카탈로그 세 가지 가상 프리셋과 다크/라이트 테마를 넣었고, 외부 라이브러리·외부 요청 없이 순수 구현했습니다.

- 스택: React + TypeScript + Vite, Python(FastAPI) + SQLite
- 실행: `cd json-lens && npm install && npm run dev`
- 주요 파일: `src/App.tsx`, `src/lib/json.ts`(파서·포매팅·키 정렬), `src/lib/path.ts`(경로 해석), `src/lib/diff.ts`(재귀 Diff), `src/lib/presets.ts`, `src/lib/selfcheck.ts`, `src/components/editor/EditorPanel.tsx`, `src/components/diff/DiffResults.tsx`, `src/components/PathExplorer.tsx`
- 비고: 빌드 1회 6,139P(품질 우선). 빌드 막판에 플랫폼이 응답 중단을 알렸고(포인트 소진 시점) 그때까지 만든 상태가 저장되어 앱 검증·미리보기(추가 2·삭제 1·변경 2 Diff 포함)는 정상입니다. AI 뽐내기 게시판에 익명 등록했습니다.

## 포인트 사용 요약

바이브코딩 지원 포인트는 총 40,000P이며, 앱을 빌드할 때마다 소모됩니다.

| 날짜 | 작업 | 사용 포인트 | 잔여 |
|---|---|---|---|
| 2026-11-18 | (이전 회차) 연말정산 카드 황금비율 계산기 — 생성 1회 + 수정 2회 | 2,207P | 37,793P |
| 2026-12-14 | 마감체크 빌드 1회 (품질 우선) | 5,442P | 32,351P |
| 2026-12-14 | 오빗(Orbit) 빌드 1회 + 화면 렌더링 수정 1회 | 5,768P | 26,478P |
| 2026-12-14 | 아키텍처 질문 1회 (앱 수정 없음) | 142P | 26,336P |
| 2026-12-14 | 하루결 빌드 1회 + 실패·수정 재시도 2회 (미리보기 서버 미기동) | 8,108P | 18,228P |
| 2026-12-15 | 폴드 AI 허브 빌드 1회 (품질 우선) | 996P | 17,232P |
| 2026-12-15 | 폴드 AI 허브 보강 수정 1회 (HubViewModel·Glance 위젯·온보딩 3단계) | 712P | 16,520P |
| 2026-12-15 | AI 뽐내기 게시(익명, 게시글 4191) | 17P | 16,503P |
| 2026-12-15 | XML 설정 검사기 빌드 1회 (첫 빌드 흰 화면 → 자체 복구 시도 포함) | 1,237P | 15,266P |
| 2026-12-15 | XML 설정 검사기 흰 화면 수정(App.tsx 복구·검증) | 593P | 14,673P |
| 2026-12-15 | AI 뽐내기 게시(익명, 게시글 4192) | 10P | 14,663P |
| 2026-12-15 | (낮) 코드 리뷰/개선 1회 | 1,128P | 13,535P |
| 2026-12-15 | 출근길 대시보드 빌드 1회 (품질 우선) | 687P | 12,848P |
| 2026-12-15 | 출근길 대시보드 수정 라운드 1 (Leaflet 제거·SVG 노선도·카운트다운·날씨 정렬 + 자동 보강·자체 검증) | 1,493P | 11,355P |
| 2026-12-15 | 출근길 대시보드 수정 라운드 2 (노선 스키매틱 380px 정렬·지점명 보정 + 자체 검증 3회) | 746P | 10,609P |
| 2026-12-16 | SubWatch 빌드 1회 (품질 우선, 메인 GPT-6.2 Astra · 작업 AI Claude Opus 5.5/GPT-6.2 Sol) | 4,470P | 6,139P |
| 2026-12-16 | JsonLens 빌드 1회 (품질 우선, 막판에 응답 중단 → 빌드된 부분까지 저장) | 6,139P | 0P |

> 참고: 하루결은 화면 미리보기가 뜨지 않은 채 빌드 시도가 여러 번 실패하며 포인트가 소모되었습니다. 12-16 밤 SubWatch·JsonLens 두 앱을 품질 우선으로 빌드해 **12-23 마감 전에 40,000P를 전액 소진**했습니다(잔여 0).
