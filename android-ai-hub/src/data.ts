export type HubStatus = 'blocked' | 'done' | 'working' | 'unknown'
export type Confidence = '높음' | '보통' | '낮음' | '미확인'

export type HubApp = { id: string; name: string; icon: string; packageName: string; status: HubStatus; confidence: Confidence; lastEvent: number; recentUse: boolean }
export type EventLog = { id: string; appId: string; type: string; evidence: string; at: number; dedupeKey: string }
export type Permissions = { notifications: boolean; usage: boolean; battery: boolean; dismissedUsage: boolean }
export type SimState = { apps: HubApp[]; events: EventLog[]; permissions: Permissions; fold: 'cover' | 'main'; onboardingStep: number }

export const initialState: SimState = {
  fold: 'main', onboardingStep: 0,
  permissions: { notifications: false, usage: false, battery: false, dismissedUsage: false },
  apps: [
    { id: 'pickle', name: '피클', icon: 'P', packageName: 'ai.pickle.app', status: 'working', confidence: '높음', lastEvent: Date.now() - 5 * 60000, recentUse: true },
    { id: 'muse', name: '뮤즈', icon: 'M', packageName: 'com.muse.ai', status: 'blocked', confidence: '높음', lastEvent: Date.now() - 9 * 60000, recentUse: true },
    { id: 'claude', name: '클로드', icon: 'C', packageName: 'com.anthropic.claude', status: 'done', confidence: '보통', lastEvent: Date.now() - 18 * 60000, recentUse: false },
    { id: 'gemini', name: '제미나이', icon: 'G', packageName: 'com.google.android.apps.bard', status: 'unknown', confidence: '미확인', lastEvent: Date.now() - 37 * 60000, recentUse: false },
  ],
  events: [
    { id: 'e1', appId: 'pickle', type: '진행', evidence: '초안 생성을 진행하고 있어요 · 62%', at: Date.now() - 5 * 60000, dedupeKey: 'pickle-progress-62' },
    { id: 'e2', appId: 'muse', type: '승인 대기', evidence: '게시 전 최종 승인이 필요합니다', at: Date.now() - 9 * 60000, dedupeKey: 'muse-approval' },
    { id: 'e3', appId: 'claude', type: '완료', evidence: '요청하신 분석 결과가 도착했습니다', at: Date.now() - 18 * 60000, dedupeKey: 'claude-done' },
  ],
}

export const statusLabel: Record<HubStatus, string> = { blocked: '승인 대기', done: '완료', working: '작업 중', unknown: '미확인' }
export const relativeTime = (timestamp: number) => {
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000))
  return minutes === 0 ? '방금 전' : `${minutes}분 전`
}
