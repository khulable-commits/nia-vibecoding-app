import { useEffect, useRef, useState } from 'react'
import type { EventItem, EventStatus } from '../../lib/events'
import { dateLabel, daysLeft } from '../../lib/events'
import Artwork from '../Artwork'
import Icon from '../Icon'

interface Props {
  event: EventItem
  today: string
  onEdit: () => void
  onDelete: () => void
  onStatus: (id: number, status: EventStatus) => Promise<void>
}

export default function EventCard({ event, today, onEdit, onDelete, onStatus }: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const menu = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  const left = daysLeft(event.deadline, today)
  const badge = left < 0 ? '마감됨' : left === 0 ? 'D-DAY' : `D-${left}`
  const tone = left < 0 ? 'past' : left === 0 ? 'today' : left <= 3 ? 'soon' : 'active'

  useEffect(() => {
    if (!open) return
    function outside(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Node)) setOpen(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') { setOpen(false); more.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  async function changeStatus(value: EventStatus) {
    setBusy(true)
    setError('')
    try { await onStatus(event.id, value) }
    catch (err) { setError(err instanceof Error ? err.message : '상태를 저장하지 못했어요.') }
    finally { setBusy(false) }
  }

  return <article className={`event-card ${left < 0 ? 'closed-event' : ''}`} aria-labelledby={`event-${event.id}`}>
    <div className="event-top">
      <div className={`art-tile art-${event.artwork}`}><Artwork kind={event.artwork}/></div>
      <div className="event-identity">
        <span className={`deadline-badge ${tone}`}>{badge}</span>
        <h3 id={`event-${event.id}`}>{event.title}</h3>
        <div className="organizer"><Icon name="building" size={13}/><span className="visually-hidden">주최: </span>{event.organizer}</div>
      </div>
      <div className="event-menu" ref={menu} onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}>
        <button type="button" className="more-button" ref={more} aria-label={`${event.title} 관리`}
          aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}><Icon name="more" size={20}/></button>
        {open && <div className="card-popover">
          <button onClick={() => { setOpen(false); more.current?.focus(); onEdit() }}><Icon name="edit" size={15}/>수정</button>
          <button className="destructive" onClick={() => { setOpen(false); more.current?.focus(); onDelete() }}>
            <Icon name="trash" size={15}/>삭제
          </button>
        </div>}
      </div>
    </div>
    <div className="reward-line"><span className="reward-label"><Icon name="gift" size={16}/>경품</span>
      <span className="reward-text">{event.prize}</span></div>
    <div className="event-bottom">
      <div className="event-dates">
        <div><span><Icon name="calendar" size={12}/>마감일</span><time dateTime={event.deadline}>{dateLabel(event.deadline)}</time></div>
        <div><span><Icon name="megaphone" size={12}/>발표일</span><time dateTime={event.announcement}>{dateLabel(event.announcement)}</time></div>
      </div>
      <div className={`status-select ${event.status === '당첨' ? 'won' : event.status === '미당첨' ? 'lost' : ''}`}>
        <i aria-hidden="true"/><select aria-label={`${event.title} 진행 상태`} value={event.status} disabled={busy}
          onChange={e => void changeStatus(e.target.value as EventStatus)}>
          {['응모함', '당첨', '미당첨'].map(status => <option key={status}>{status}</option>)}
        </select><Icon name="chevron" size={13}/>
      </div>
    </div>
    {error && <p className="card-error" role="alert">{error}</p>}
  </article>
}
