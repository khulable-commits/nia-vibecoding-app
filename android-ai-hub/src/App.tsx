import { useEffect, useMemo, useState } from 'react'
import { api } from './lib/api'
import { EventLog, HubApp, HubStatus, SimState, initialState } from './data'
import { AppCard } from './components/AppCard'
import { Timeline } from './components/Timeline'
import { WidgetPreview } from './components/WidgetPreview'
const deepLinks: Record<string, string> = { pickle: 'pickle://hub/tasks', muse: 'muse://home', claude: 'claude://chat', gemini: 'gemini://assistant' }
const evidence: Record<Exclude<HubStatus, 'unknown'>, { type: string; text: string }> = {
  blocked: { type: '승인 대기', text: '계속하려면 승인 또는 입력이 필요합니다' },
  done: { type: '완료', text: '요청한 결과와 응답이 도착했습니다' },
  working: { type: '진행', text: '작업을 처리하고 있어요 · 진행 상태 감지' },
}
export default function App() {
  const [state, setState] = useState<SimState>(initialState)
  const [filter, setFilter] = useState('all')
  const [newestFirst, setNewestFirst] = useState(true)
  const [toast, setToast] = useState('')
  const [ready, setReady] = useState(false)
  const [targetId, setTargetId] = useState('pickle')
  const [launchResult, setLaunchResult] = useState('앱 카드를 탭하면 여기에서 딥링크 실행 결과를 확인할 수 있어요.')
  const selected = state.apps.find(app => app.id === targetId) ?? state.apps[0]
  useEffect(() => { (async () => { try { const saved = localStorage.getItem('fold-hub-state'); if (saved) setState(JSON.parse(saved)); const response = await api('state'); const remote = await response.json(); if (!saved && remote.payload) setState(JSON.parse(remote.payload)) } catch { /* 예시 모드는 연결 실패에도 동작 */ } finally { setReady(true) } })() }, [])
  useEffect(() => { if (!ready) return; const payload = JSON.stringify(state); localStorage.setItem('fold-hub-state', payload); api('state', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payload }) }).catch(() => undefined) }, [state, ready])
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 2800); return () => window.clearTimeout(timer) }, [toast])
  const kpis = useMemo(() => ({ blocked: state.apps.filter(a => a.status === 'blocked').length, working: state.apps.filter(a => a.status === 'working').length, done: state.apps.filter(a => a.status === 'done').length, unknown: state.apps.filter(a => a.status === 'unknown').length }), [state.apps])
  const update = (fn: (current: SimState) => SimState) => setState(current => fn(current))
  const simulate = (status: Exclude<HubStatus, 'unknown'>) => update(current => {
    const item = evidence[status]; const now = Date.now()
    const apps = current.apps.map(app => app.id === selected.id ? { ...app, status, confidence: status === 'done' ? '보통' : '높음', lastEvent: now } : app)
    const event: EventLog = { id: `${now}`, appId: selected.id, type: item.type, evidence: item.text, at: now, dedupeKey: `${selected.id}-${status}-${Math.floor(now / 60000)}` }
    return { ...current, apps, events: [event, ...current.events] }
  })
  const elapse = () => update(current => ({ ...current, apps: current.apps.map(app => ({ ...app, status: 'unknown', confidence: '미확인', lastEvent: app.lastEvent - 31 * 60000 })) }))
  const launch = (app: HubApp) => {
    const link = deepLinks[app.id]; const now = Date.now()
    const log: EventLog = { id: `launch-${now}`, appId: app.id, type: '런처', evidence: `딥링크 시도: ${link} · 실패 시 공식 앱 런처로 전환`, at: now, dedupeKey: `launch-${app.id}-${now}` }
    setTargetId(app.id); update(current => ({ ...current, events: [log, ...current.events] }))
    const opened = window.open(link, '_blank', 'noopener,noreferrer')
    const result = opened ? '새 창 실행을 요청했습니다. 브라우저 또는 기기에 따라 차단될 수 있어요.' : '새 창이 차단되었어요. Android에서는 ACTION_MAIN 런처로 전환하도록 기록했습니다.'
    setLaunchResult(result); setToast(`${link} 딥링크를 시도했어요`)
  }
  const permission = (key: 'notifications' | 'usage' | 'battery', allowed: boolean) => update(current => ({ ...current, onboardingStep: Math.min(3, current.onboardingStep + 1), permissions: { ...current.permissions, [key]: allowed, ...(key === 'usage' && !allowed ? { dismissedUsage: true } : {}) } }))
  return <div className="shell"><header className="topbar"><div><p className="eyebrow">GALAXY FOLD · NOTIFICATION HUB</p><h1>폴드 <em>AI 허브</em></h1></div><div className="header-actions"><span className="live-pill"><i/> 예시 데이터</span><button className="fold-toggle" onClick={() => update(s => ({ ...s, fold: s.fold === 'main' ? 'cover' : 'main' }))}>{state.fold === 'main' ? '커버 화면으로' : '메인 화면으로'}</button></div></header>
    <main className="layout"><section className="simulator-area"><div className={`fold-device ${state.fold}`}><div className="device-label">{state.fold === 'main' ? '7.6” MAIN' : '6.2” COVER'}</div><div className="phone-screen"><div className="phone-bar"><span>9:41</span><span>● ● ▮</span></div><div className="phone-content"><p className="screen-kicker">AI 알림 관제</p><h2>오늘의 작업 흐름</h2><div className="phone-kpis"><span>{kpis.blocked}<small>대기</small></span><span>{kpis.working}<small>진행</small></span><span>{kpis.done}<small>완료</small></span></div><div className="phone-cards">{state.apps.map(app => <AppCard app={app} onLaunch={launch} key={app.id}/>)}</div></div></div></div></section>
      <section className="operations-panel"><section className="controls"><div className="section-heading"><div><p className="eyebrow">예시 알림 생성</p><h2>상태 추론 시뮬레이션</h2></div></div><div className="target-tabs">{state.apps.map(app => <button className={targetId === app.id ? 'selected' : ''} onClick={() => setTargetId(app.id)} key={app.id}>{app.name}</button>)}</div><p className="selected-app">변경 대상: {selected.name}</p><div className="control-buttons"><button onClick={() => simulate('blocked')}>승인 대기 알림 도착</button><button onClick={() => simulate('done')}>완료 알림 도착</button><button onClick={() => simulate('working')}>진행 알림 도착</button><button className="outline" onClick={elapse}>30분 경과</button></div><p className="rule-note">30분 동안 갱신이 없으면 미확인 상태로 자동 강등됩니다.</p></section>
        <section className="launcher-panel"><p className="eyebrow">딥링크 런처 테스트</p><h2>실행 상태</h2><code className="active-link">{deepLinks[selected.id]}</code><p>{launchResult}</p><div className="launch-log"><b>최근 실행 기록</b>{state.events.filter(event => event.type === '런처').slice(0, 3).map(event => <span key={event.id}>{event.evidence}</span>)}{!state.events.some(event => event.type === '런처') && <span>아직 실행 기록이 없어요.</span>}</div></section>
        <Timeline events={state.events} apps={state.apps} filter={filter} setFilter={setFilter} newestFirst={newestFirst} toggleSort={() => setNewestFirst(v => !v)}/>
      </section>
      <aside className="side"><section className="kpi-strip">{([['blocked','승인 대기'],['working','작업 중'],['done','완료'],['unknown','미확인']] as const).map(([key,label]) => <div key={key} className={`kpi status-${key}`}><strong className="tabular">{kpis[key]}</strong><span>{label}</span></div>)}</section><section className="onboarding"><p className="eyebrow">권한 온보딩 · {Math.min(state.onboardingStep + 1, 3)}/3</p><h2>{!state.permissions.notifications ? '알림 접근은 필수예요' : !state.permissions.usage && !state.permissions.dismissedUsage ? '최근 사용은 선택이에요' : !state.permissions.battery ? '배터리 예외를 안내해요' : '설정이 완료됐어요'}</h2>{!state.permissions.notifications ? <><p>화이트리스트 앱의 예시 알림만 정규화합니다.</p><button onClick={() => permission('notifications', true)}>알림 접근 허용</button></> : !state.permissions.usage && !state.permissions.dismissedUsage ? <><p>거부하면 최근 사용 칸만 숨기고 나머지는 정상 동작합니다.</p><div className="button-row"><button onClick={() => permission('usage', true)}>선택 허용</button><button className="outline" onClick={() => permission('usage', false)}>이번에는 건너뛰기</button></div></> : !state.permissions.battery ? <><p>삼성 One UI에서 안정적인 감지를 위해 예외 설정을 안내합니다.</p><div className="button-row"><button onClick={() => permission('battery', true)}>안내 확인</button><button className="outline" onClick={() => permission('battery', false)}>나중에</button></div></> : <p className="complete">✓ 필수 설정을 마쳤습니다. 실제 권한을 실행하지 않는 시뮬레이터입니다.</p>}</section><WidgetPreview apps={state.apps} mode="cover" onLaunch={launch}/><WidgetPreview apps={state.apps} mode="main" onLaunch={launch}/></aside>
    </main>{toast && <div className="toast" role="status">{toast}</div>}</div>
}
