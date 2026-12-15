# AI Hub for Galaxy Fold — Android 구현 메모

## 목적과 개인정보 원칙
이 프로젝트는 AI 앱의 작업 상태를 한 화면에 모으기 위한 Android Compose 구현 초안입니다. `NotificationListenerService`는 허용 패키지(피클·뮤즈·클로드·제미나이)만 통과시키며, 그 외 알림은 즉시 폐기합니다. 알림 원문 전체 대신 이벤트 종류, 감지 시각, 짧은 근거 문구, 중복 방지 키만 Room에 저장합니다.

> 실제 앱별 패키지명·공식 딥링크는 배포 전 각 제공사의 현재 문서와 설치된 앱 정보를 다시 검증해야 합니다. 알림 문구는 수시로 바뀔 수 있어 상태 규칙도 함께 점검하세요.

## 권한 흐름
1. **알림 접근(필수)**: 시스템 설정에서 알림 접근 권한을 허용합니다.
2. **사용 기록(선택)**: `UsageStatsManager` 권한을 거부해도 허브는 작동하며, 최근 사용 표시만 숨깁니다.
3. **배터리 예외 안내**: One UI의 절전 정책 때문에 알림 수집이 지연될 수 있어 예외 설정을 안내합니다. 사용자가 직접 결정해야 하며 강제하면 안 됩니다.

## ADB 테스트
```bash
adb shell settings put secure enabled_notification_listeners com.herdr.aihub/.NotificationListener
adb shell am start -a android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
adb shell am start -a android.settings.USAGE_ACCESS_SETTINGS
adb shell dumpsys notification --noredact
```

## 딥링크 표
| 앱 | 예시 딥링크 | 실패 시 |
|---|---|---|
| 피클 | `pickle://hub/tasks` | `ACTION_MAIN` 런치 인텐트 |
| 뮤즈 | `muse://home` | `ACTION_MAIN` 런치 인텐트 |
| 클로드 | `claude://chat` | `ACTION_MAIN` 런치 인텐트 |
| 제미나이 | `gemini://assistant` | `ACTION_MAIN` 런치 인텐트 |

## 삼성 One UI 배터리 예외
앱에서 `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` 안내를 열 수 있지만 최종 결정은 사용자가 합니다. 필요 시 **설정 → 배터리 → 백그라운드 사용 제한 → 절전 예외 앱**에서 허브를 확인하도록 안내하세요. Play 배포 시 권한 사용 목적, 알림 최소 수집 원칙, 백그라운드 동작 이유를 명확히 고지해야 합니다.

## 상태 추론
- `blocked`: 승인·입력 대기 문구 감지
- `done`: 완료·응답 도착 문구 감지
- `working`: 진행률 또는 작업 중 문구가 있을 때만 표시
- `unknown`: 그 외 또는 30분 무갱신

신뢰도는 문구의 명확성에 따라 높음·보통·낮음·미확인으로 표시합니다. 실제 기기 권한 실행, 외부 계정 로그인, 결제, 메일·문자 발송은 이 프로젝트에 포함하지 않습니다.
