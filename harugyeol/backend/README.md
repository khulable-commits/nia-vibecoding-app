# 하루결 백엔드 연동

- `GET /api/entries` → `{entries: Entry[]}`. 날짜 내림차순입니다.
- `PUT /api/entries/{date}` ← `{text, emotion}` → `Entry`. 같은 날짜는 덮어쓰며, 새 코멘트는 바로 전 코멘트와 다릅니다. 본문은 앞뒤 공백을 제외하고 1–500자입니다.
- `DELETE /api/entries/{date}` → `{ok: true}`. 이미 비어 있어도 성공합니다.
- `GET /api/stats?days=7&end=2026-03-10` (`days`는 `7` 또는 `30`) → `{days, total, streak, topEmotion, distribution, trend, keywords}`. `end`를 포함하며, `trend`는 날짜 오름차순이고 빈 날짜의 `emotion`은 `null`입니다. `keywords`는 `{word, count}[]`로 최대 10개입니다. `streak`는 기간 필터와 무관하며, 오늘 기록이 아직 없으면 어제부터 이어진 연속 기록을 셉니다.
- `GET /api/insights?today=2026-03-10` → `{todaySummary: string|null, recommendedEmotion: string|null}`. 추천은 해당 날짜까지 최근 30일의 최다 감정이며 그 기간에 기록이 없다면 그 이전 최근 기록을 참고합니다.
- `GET /api/export` → 모든 기록의 `{entries: Entry[]}` JSON 첨부 파일. 통계 기간과 무관합니다.

`Entry`는 `{date, text, emotion, comment, summary, created_at, updated_at}`입니다. 감정은 `기쁨`, `평온`, `지침`, `불안`, `짜증`, `뿌듯함` 중 하나입니다. 날짜는 현지 달력의 `YYYY-MM-DD` 문자열을 그대로 사용합니다. 현지 날짜 기준을 유지하려면 프런트엔드에서 `end`와 `today`를 명시합니다. 저장 시각은 UTC입니다. 코멘트가 응답에 바로 포함되며 약 1초 지연 표시는 프런트엔드의 역할입니다.

## 테스트

프로젝트 루트에서 `python -m unittest backend.test_diary -v`를 실행합니다. 테스트는 임시 SQLite 파일과 ASGI 앱만 사용하므로 운영 데이터베이스나 실행 중인 서버에 영향을 주지 않습니다.
