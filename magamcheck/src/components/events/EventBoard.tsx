import { useMemo, useState } from 'react'
import { daysLeft, type EventDraft, type EventItem, type EventStatus } from '../../lib/events'
import Icon from '../Icon'
import EventCard from './EventCard'
import { DeleteDialog, EventForm } from './EventDialogs'
import './board.css'

interface Props {
  events: EventItem[]
  today: string
  createOpen: boolean
  onCloseCreate: () => void
  onOpenCreate: () => void
  onSave: (draft: EventDraft, id?: number) => Promise<void>
  onDelete: (id: number) => Promise<void>
  onStatus: (id: number, status: EventStatus) => Promise<void>
}

function Choice({ label, icon, value, change, options, className = '' }: {
  label: string; icon?: string; value: string; change: (value: string) => void
  options: [string, string][]; className?: string
}) {
  return <div className={`filter-choice ${className} ${icon ? 'with-icon' : ''}`}>
    {icon && <span className="choice-icon"><Icon name={icon} size={15}/></span>}
    <select aria-label={label} value={value} onChange={e => change(e.target.value)}>
      {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
    </select><Icon name="chevron" size={14}/>
  </div>
}

export default function EventBoard({ events, today, createOpen, onCloseCreate, onOpenCreate, onSave, onDelete, onStatus }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [duration, setDuration] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [editing, setEditing] = useState<EventItem | null>(null)
  const [deleting, setDeleting] = useState<EventItem | null>(null)
  const filtered = query.trim() !== '' || status !== 'all' || duration !== 'all'
  const rows = useMemo(() => events.filter(event => {
    const left = daysLeft(event.deadline, today)
    return event.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
      && (status === 'all' || status === event.status)
      && (duration === 'all' || (left >= 0 && left < Number(duration)))
  }).sort((a, b) => {
    if (sort === 'announcement') return a.announcement.localeCompare(b.announcement) || a.id - b.id
    const x = daysLeft(a.deadline, today)
    const y = daysLeft(b.deadline, today)
    if ((x < 0) !== (y < 0)) return x < 0 ? 1 : -1
    return (x < 0 ? y - x : x - y) || a.id - b.id
  }), [events, today, query, status, duration, sort])
  function reset() { setQuery(''); setStatus('all'); setDuration('all'); setSort('deadline') }
  async function saveNew(draft: EventDraft) { await onSave(draft); reset() }

  return <section className="event-board" aria-labelledby="event-heading">
    <div className="list-heading"><div><h2 id="event-heading">이벤트 목록</h2>
      <span className="result-count" aria-label={`이벤트 ${rows.length}건`}>{rows.length}</span></div>
      {filtered ? <button className="reset-filter" onClick={reset}><Icon name="refresh" size={13}/>필터 초기화</button>
        : <p>마감 일정과 응모 결과를 관리하세요.</p>}
    </div>
    <div className="filters" role="search" aria-label="이벤트 검색 및 필터">
      <label className="search-box"><Icon name="search" size={17}/>
        <input type="search" placeholder="이벤트 제목 검색" aria-label="이벤트 제목 검색" value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <Choice label="상태 필터" value={status} change={setStatus}
        options={[["all", "상태 전체"], ["응모함", "응모함"], ["당첨", "당첨"], ["미당첨", "미당첨"]]}/>
      <Choice label="남은 기간 필터" value={duration} change={setDuration}
        options={[["all", "남은 기간 전체"], ["1", "오늘 마감"], ["3", "3일 이내"], ["7", "7일 이내"]]}/>
      <Choice label="정렬 방식" className="sort-filter" icon="sort" value={sort} change={setSort}
        options={[["deadline", "마감 임박순"], ["announcement", "발표일순"]]}/>
    </div>
    {rows.length ? <div className="event-grid">
      {rows.map(event => <EventCard key={event.id} event={event} today={today} onStatus={onStatus}
        onEdit={() => setEditing(event)} onDelete={() => setDeleting(event)}/>)}
    </div> : <div className="empty-events"><div className="empty-symbol"><Icon name={events.length ? 'search' : 'gift'} size={30}/></div>
      <h3>{events.length ? '조건에 맞는 이벤트가 없어요' : '등록된 이벤트가 없어요'}</h3>
      <p>{events.length ? '다른 제목을 검색하거나 필터를 변경해 보세요.' : '관심 있는 이벤트를 등록하고 마감 일정을 관리해 보세요.'}</p>
      <button className="secondary-action" onClick={events.length ? reset : onOpenCreate}>
        {events.length ? '필터 초기화' : '첫 이벤트 등록'}
      </button>
    </div>}
    {createOpen && <EventForm close={onCloseCreate} onSave={saveNew}/>}
    {editing && <EventForm event={editing} close={() => setEditing(null)} onSave={onSave}/>}
    {deleting && <DeleteDialog event={deleting} close={() => setDeleting(null)} onDelete={onDelete}/>}
  </section>
}
