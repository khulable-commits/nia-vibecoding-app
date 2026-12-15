# XML 설정 검사기 (XML·LINT)

사내 업무용 XML 설정 파일을 붙여넣으면 **문법 오류·중복 키·의심 속성**을 즉시 잡아 주고, **들여쓰기와 속성 순서**를 규칙대로 정리해 주는 터미널 스타일 개발자 도구입니다.

NIA 모두의 AI 실험실 「모두의 AI 바이브코딩 V1.2」(품질 우선 · 레트로 그린 스크린)에서 만들었습니다.

## 기능

- **입력**: XML 붙여넣기(줄 번호 있는 모노스페이스 에디터, 입력 즉시 검사), `.xml` 파일 열기, 내장 샘플 3종(정상 설정 / 중복 키 / 깨진 XML), 전체 지우기
- **실시간 린트**
  - `XML-SYNTAX` — 파싱 실패 시 한국어 메시지와 줄·열(닫는 태그 불일치, 루트 2개, 인용 오류 등)
  - `DUP-TAG` · `DUP-KEY` — 같은 부모 아래 중복 태그, 중복 `name`/`key` 속성 (ERROR)
  - `ATTR-UNKNOWN` · `ATTR-EMPTY` · `ATTR-CASE` · `ATTR-DEPRECATED` — 화이트리스트에 없는 속성, 빈 값, 대소문자 혼용, deprecated 속성 (WARN)
  - `FORMAT-BLANK` — 과도한 빈 줄 (INFO)
  - 각 경고는 심각도·규칙 ID·줄·열·근거 스니펫·수정 제안을 함께 표시하고, 누르면 에디터의 해당 줄로 이동
- **자동 포맷**: 들여쓰기 2칸/4칸/Tab, 속성 정렬, 주석 보존, 빈 줄 정리, 마지막 개행 보장 → `FORMATTED.XML` 패널에 표시, 복사·다운로드
- **DIFF**: 포맷 전/후를 줄 단위로 비교(추가·삭제·변경 색 구분, 변경 건수 요약)
- **요약 바**: 줄 수 · 요소 수 · ERROR · WARN · 처리 시간(ms) · `PASS`/`PROBLEMS` 배지
- **규칙 패널**: 규칙별 on/off, 카테고리 탭(전체/문법/중복/속성/포맷)
- **이력**: 검사 원문과 결과 요약을 SQLite(FastAPI)에 저장하고 최근 5건 재호출, 백엔드가 없으면 localStorage로 폴백
- **키보드**: `Ctrl+Enter` 검사 · `Ctrl+Shift+F` 포맷 · `Ctrl+Shift+C` 결과 복사

## 실행

```bash
npm install
npm run dev          # http://localhost:5173
python backend/main.py   # 선택: 검사 이력 저장(FastAPI + SQLite)
```

## 구조

| 경로 | 내용 |
|---|---|
| `src/App.tsx` | 단일 화면 UI(요약 바 · 도구 모음 · 입력 에디터 · 결과/DIFF · 규칙 패널) |
| `src/lib/rules.ts` | 린트 규칙 엔진과 포맷터 |
| `src/lib/rules.test.ts` | 규칙 엔진 단위 테스트 |
| `src/lib/api.ts` | 이력 저장 API(localStorage 폴백 포함) |
| `backend/main.py` | FastAPI + SQLite 이력 저장 |

## 스크린샷

- `../docs/screenshots/xml-lint-pass.png` — 정상 설정: `[ PASS ]`와 포맷 결과
- `../docs/screenshots/xml-lint-problems.png` — 중복 키 샘플: ERROR 3건(줄·열·수정 제안)

## 빌드 비용

| 날짜 | 작업 | 사용 포인트 | 잔여 |
|---|---|---|---|
| 2026-12-15 | 빌드 1회 (첫 빌드가 흰 화면으로 끝나 자체 복구 시도) | 1,237P | 15,266P |
| 2026-12-15 | 흰 화면 오류 수정(App.tsx 복구) + 자체 검증 | 593P | 14,673P |
| 2026-12-15 | AI 뽐내기 게시(익명, 게시글 4192) | 10P | 14,663P |

> 첫 빌드에서 작업 공간이 비면서 `src/App.tsx`가 사라져 미리보기가 흰 화면이 되었고, 수정 라운드에서 복구했습니다. 같은 증상이 다시 나오면 "미리보기가 흰 화면이다, App.tsx와 마운트를 복구해 달라"고 요청하면 됩니다.
