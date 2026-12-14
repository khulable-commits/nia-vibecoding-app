import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { asDate, localDate, dateLabel, type Entry } from '../lib/journal'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const COLORS = ['#cead55', '#91ac86', '#91a8bc', '#b09cc6', '#cf9378', '#cc8d9c']
const MOODS = ['기쁨', '평온', '지침', '불안', '짜증', '뿌듯함']
interface Props {
  day: string
  today: string
  entries: Entry[]
  onSelect: (day: string) => void
}

function monthDays(month: string) {
  const first = asDate(`${month}-01`)
  return Array.from({length: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()},
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
}

export default function CalendarStrip({day, today, entries, onSelect}: Props) {
  const month = day.slice(0, 7)
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({start: false, end: false})
  const entriesByDate = new Map(entries.map(entry => [entry.date, entry]))
  function trackEdges() {
    const el = ref.current
    if (el) setEdges({start: el.scrollLeft <= 2, end: el.scrollWidth - el.scrollLeft - el.clientWidth <= 2})
  }
  useLayoutEffect(() => {
    const el = ref.current
    const btn = el?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    if (btn && el) el.scrollLeft = btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2
    trackEdges()
  }, [day])
  useEffect(() => {
    const observer = new ResizeObserver(() => trackEdges())
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  function moveMonth(amount: number) {
    const from = asDate(day)
    const last = new Date(from.getFullYear(), from.getMonth() + amount + 1, 0).getDate()
    onSelect(localDate(new Date(from.getFullYear(), from.getMonth() + amount, Math.min(last, from.getDate()))))
  }
  function scrollDays(direction: number) {
    const el = ref.current
    if (el) el.scrollBy({left: direction * el.clientWidth * 0.88,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
  }
  const label = `${month.slice(0, 4)}년 ${Number(month.slice(5))}월`
  return <section className="calendar-panel" aria-label="날짜 선택 달력">
    <div className="cal-header">
      <div className="month-controls">
        <Icon name="calendar" size={18}/><h2>{label}</h2>
        <button className="month-arrow" onClick={() => moveMonth(-1)} aria-label="이전 달"><Icon name="chevron-left" size={14}/></button>
        <button className="month-arrow" onClick={() => moveMonth(1)} aria-label="다음 달"><Icon name="chevron-right" size={14}/></button>
      </div>
      <div className="cal-legend"><i /> 기록한 날</div>
      <button className="back-today" onClick={() => onSelect(today)}>오늘</button>
    </div>
    <div className="ribbon-wrap">
      <button className="scroll-arrow" disabled={edges.start} aria-label="앞 날짜 보기" onClick={() => scrollDays(-1)}>
        <Icon name="chevron-left" size={16}/></button>
      <div ref={ref} className="date-ribbon" onScroll={trackEdges}>
        {monthDays(month).map(key => {
          const weekday = asDate(key).getDay()
          const entry = entriesByDate.get(key)
          const isToday = key === today
          return <button key={key} onClick={() => onSelect(key)} aria-pressed={day === key}
            aria-label={`${dateLabel(key)}${isToday ? ', 오늘' : ''}, ${entry ? `${entry.emotion} 기록` : '기록 없음'}`}
            className={`day-cell ${day === key ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}>
            <span className={`weekday weekday-${weekday}`}>{WEEKDAYS[weekday]}</span>
            <strong>{Number(key.slice(-2))}</strong>
            {entry && <i className="emotion-mark" style={{backgroundColor: COLORS[MOODS.indexOf(entry.emotion)]}}/>}
          </button>
        })}
      </div>
      <button className="scroll-arrow" disabled={edges.end} aria-label="뒤 날짜 보기" onClick={() => scrollDays(1)}>
        <Icon name="chevron-right" size={16}/></button>
    </div>
  </section>
}
