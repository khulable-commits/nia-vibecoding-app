import { useRef, useState } from 'react'
import { EMOTIONS, type Emotion, asDate } from '../lib/journal'
import { MoodFace } from './MoodFace'

export interface TrendItem { date: string; emotion: Emotion | null }
export const EMOTION_COLORS: Record<Emotion, string> = {
  기쁨: '#d4a94a', 평온: '#84a778', 지침: '#8aa7bc',
  불안: '#ab92c2', 짜증: '#cf9171', 뿌듯함: '#ca8a97',
}
function shortDate(date: string) {
  const d = asDate(date)
  return `${d.getMonth() + 1}/${d.getDate()}`
}
export default function TrendChart({ trend }: { trend: TrendItem[] }) {
  const [active, setActive] = useState<number | null>(null)
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const col = 100 / trend.length
  const x = (index: number) => (index + .5) * col
  const y = (emotion: Emotion) => (EMOTIONS.indexOf(emotion) + .5) * 100 / 6
  const selected = active === null ? null : trend[active]
  return <div className="mood-timeline" aria-label="날짜별 감정 흐름">
    <div className="timeline-legend" aria-hidden="true">
      {EMOTIONS.map(e => <span key={e}><i style={{ background: EMOTION_COLORS[e] }}/>{e}</span>)}
    </div>
    <div className="timeline-plot">
      <div className="timeline-rules" aria-hidden="true">{EMOTIONS.map(e => <i key={e}/>)}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="timeline-lines" aria-hidden="true">
        {trend.map((item, i) => {
          const prev = trend[i - 1]?.emotion
          return item.emotion && prev ? <line key={item.date} x1={x(i - 1)} y1={y(prev)}
            x2={x(i)} y2={y(item.emotion)} vectorEffect="non-scaling-stroke"
            stroke="var(--color-border-strong)" strokeWidth={1.8}/> : null
        })}
      </svg>
      {trend.map((item, i) => item.emotion && <i key={item.date} className="timeline-dot"
        style={{left: `${x(i)}%`, top: `${y(item.emotion)}%`, background: EMOTION_COLORS[item.emotion]}}/>)}
      <div className="timeline-targets">
        {trend.map((item, i) => <button key={item.date} ref={el => { buttons.current[i] = el }}
          aria-label={`${shortDate(item.date)}, ${item.emotion ?? '기록 없음'}`}
          onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
          onFocus={() => setActive(i)} onClick={() => setActive(i)} onBlur={() => setActive(null)}
          onKeyDown={event => {
            if (event.key === 'Escape') setActive(null)
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
            event.preventDefault()
            const next = i + (event.key === 'ArrowLeft' ? -1 : 1)
            buttons.current[Math.max(0, Math.min(trend.length - 1, next))]?.focus()
          }}/>) }
      </div>
      {selected && <div role="tooltip" className="trend-tooltip" style={{ left: `${Math.max(17, Math.min(82, x(active!)))}%` }}>
        {shortDate(selected.date)} {selected.emotion && <MoodFace emotion={selected.emotion} size={18}/>}
        {selected.emotion ?? '기록 없음'}
      </div>}
      {!trend.some(t => t.emotion) && <span className="timeline-empty">기록을 남기면 감정의 흐름이 이어져요.</span>}
    </div>
    <div className="timeline-dates" aria-hidden="true">
      {trend.map((item, i) => (trend.length <= 7 || i % 7 === 0 || i === trend.length - 1) &&
        !(trend.length > 7 && i === trend.length - 2) && <span key={item.date}
          style={{ left: `${x(i)}%` }}>{shortDate(item.date)}</span>)}
    </div>
  </div>
}
