import { EventLog, HubApp, relativeTime } from '../data'
type Props = { events: EventLog[]; apps: HubApp[]; filter: string; setFilter: (id: string) => void; newestFirst: boolean; toggleSort: () => void }
export function Timeline({ events, apps, filter, setFilter, newestFirst, toggleSort }: Props) {
  const shown = events.filter(event => filter === 'all' || event.appId === filter).sort((a,b) => newestFirst ? b.at-a.at : a.at-b.at)
  const appName = (id: string) => apps.find(app => app.id === id)?.name ?? '알 수 없음'
  return <section className="timeline-panel" aria-labelledby="timeline-title"><div className="section-heading"><div><p className="eyebrow">정규화된 알림</p><h2 id="timeline-title">이벤트 타임라인</h2></div><button className="text-button" onClick={toggleSort} aria-label={`현재 ${newestFirst ? '최신순' : '과거순'} 정렬`}>{newestFirst ? '최신순' : '과거순'} ↕</button></div>
    <div className="filters" aria-label="앱별 타임라인 필터"><button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>전체</button>{apps.map(a => <button className={filter === a.id ? 'selected' : ''} onClick={() => setFilter(a.id)} key={a.id}>{a.name}</button>)}</div>
    <ol className="event-list" aria-live="polite">{shown.length ? shown.map(event => <li key={event.id}><span className="event-dot"/><div><p><b>{appName(event.appId)}</b> <span className="event-type">{event.type}</span></p><span>{event.evidence}</span><small>{relativeTime(event.at)} · {event.dedupeKey}</small></div></li>) : <li className="empty-state">표시할 이벤트가 없어요.</li>}</ol>
  </section>
}
