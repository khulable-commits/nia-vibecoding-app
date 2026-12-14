import { daysLeft, type EventItem } from '../lib/events'
import Artwork from './Artwork'
import Icon from './Icon'

interface SummaryProps {
  events: EventItem[]
  today: string
  loading: boolean
  unavailable: boolean
  onCreate: () => void
}

export default function Summary({ events, today, loading, unavailable, onCreate }: SummaryProps) {
  const remaining = events.map(event => daysLeft(event.deadline, today))
  const figures = [
    { title: '오늘 마감', count: remaining.filter(n => n === 0).length,
      caption: '오늘까지 응모할 이벤트', art: 'clock' },
    { title: '이번 주 마감', count: remaining.filter(n => n >= 0 && n < 7).length,
      caption: '오늘부터 7일 이내 마감', art: 'calendar' },
    { title: '전체 진행 중', count: remaining.filter(n => n >= 0).length,
      caption: '현재 응모 가능한 이벤트', art: 'tickets' },
    { title: '당첨 건수', count: events.filter(item => item.status === '당첨').length,
      caption: '당첨으로 기록한 이벤트', art: 'trophy' },
  ]
  return <section className="overview" aria-labelledby="overview-title">
    <div className="overview-head">
      <div>
        <div className="eyebrow" aria-hidden="true"><span/>OVERVIEW</div>
        <h1 id="overview-title">이벤트 대시보드</h1>
        <p>다가오는 마감 일정과 나의 응모 현황을 한눈에 확인하세요.</p>
      </div>
      <button className="create-button" onClick={onCreate} disabled={loading || unavailable}>
        <Icon name="plus" size={19}/>이벤트 등록
      </button>
    </div>
    <div className="summary-grid" aria-busy={loading}>
      {figures.map(({ title, count, caption, art }) => <article className={`metric metric-${art}`} key={art}>
        <h2>{title}</h2>
        <div className="metric-value tabular">{loading || unavailable ? '—' : count}<span>건</span></div>
        <p>{caption}</p>
        <Artwork kind={art} className="metric-art"/>
      </article>)}
    </div>
  </section>
}
