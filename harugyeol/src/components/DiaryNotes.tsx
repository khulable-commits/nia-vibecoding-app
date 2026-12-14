import { useEffect, useId, useState } from 'react'
import { api } from '../lib/api'
import { EMOTIONS } from '../lib/journal'
import type { Emotion, Entry } from '../lib/journal'
import { Icon } from './Icon'
import { MoodFace } from './MoodFace'
type NotesProps = {
  day: string
  today: string
  entry?: Entry
  revealing: boolean
  loading: boolean
  loadError: boolean
  revision: number
  chosen: Emotion | null
  disabled: boolean
  onChoose: (mood: Emotion) => void
}
type Recommendation = { day: string; revision: number; retry: number } & (
  { kind: 'ready'; mood: Emotion | null } | { kind: 'error' }
)
function LeafSketch() {
  return (
    <svg className="diary-leaf-sketch" viewBox="0 0 132 112" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M115 101C99 84 82 72 63 64c-14-6-29-9-47-9m76 26c-9-15-14-34-13-52m26 66c-13-3-31-4-46 0M69 67C55 53 51 41 50 27m15 38c-11 2-26 8-36 15" />
        <path d="M79 44c-11-8-13-21-8-32 8 8 12 19 8 32Zm1 5c3-12 13-21 24-23-2 12-13 22-24 23ZM86 67c9-11 19-15 29-15-4 12-16 18-29 15Z" fill="currentColor" fillOpacity=".14" />
        <path d="M51 40c-10-4-17-13-18-24 11 4 17 13 18 24Zm6 12c1-10 5-18 12-24 3 11-2 21-12 24ZM44 59C34 52 26 43 14 38c1 11 12 20 30 21Zm-9-3c-9 5-20 7-30 0 10-5 22-6 30 0Zm8 15c-12 0-21 4-26 11 10 2 20-2 26-11Zm20 22c-14-3-22 3-27 9 10 2 21-1 27-9Zm16-2c-8-9-17-13-27-10 7 8 17 12 27 10Z" fill="currentColor" fillOpacity=".14" />
      </g>
    </svg>
  )
}
export function DiaryNotes({ day, today, entry, revealing, loading, loadError, revision, chosen, disabled, onChoose }: NotesProps) {
  const id = useId()
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (loading || loadError) return
    const controller = new AbortController()
    const request = { day, revision, retry }
    async function load() {
      try {
        const response = await api(`insights?today=${encodeURIComponent(day)}`, { signal: controller.signal })
        if (!response.ok) throw new Error()
        const result = await response.json()
        const mood = result?.recommendedEmotion
        if (mood !== null && !EMOTIONS.includes(mood)) throw new Error()
        if (!controller.signal.aborted) setRecommendation({ ...request, kind: 'ready', mood })
      } catch {
        if (!controller.signal.aborted) setRecommendation({ ...request, kind: 'error' })
      }
    }
    void load()
    return () => controller.abort()
  }, [day, revision, retry, loading, loadError])
  const isToday = day === today
  const result = recommendation?.day === day && recommendation.revision === revision && recommendation.retry === retry
    ? recommendation : null
  const mood = result?.kind === 'ready' ? result.mood : null
  return (
    <aside className="diary-notes" aria-label="마음 코멘트와 기록 요약">
      <section className="diary-card diary-comment" aria-labelledby={`${id}-comment`}>
        <header className="diary-note-header">
          <h2 id={`${id}-comment`}><Icon name="sparkles" size={18} />마음 한마디</h2>
          <span className="diary-ai-badge">AI 코멘트</span>
        </header>
        <LeafSketch />
        <div className="diary-comment-body" role="status">
          <span className="diary-quote-mark" aria-hidden="true">“</span>
          {revealing ? (
            <p className="diary-quote diary-comment-wait">마음 한마디를 준비하고 있어요…</p>
          ) : entry ? (
            <blockquote className="diary-quote" key={entry.updated_at}>{entry.comment}</blockquote>
          ) : loading || loadError ? (
            <p className="diary-quote diary-comment-wait">{loading ? '마음 한마디를 불러오는 중이에요…' : '마음 한마디를 불러오지 못했어요.'}</p>
          ) : (
            <>
              <p className="diary-quote">{isToday ? '오늘의 마음을 들려주세요.' : '그날의 마음을 들려주세요.'}</p>
              <p className="diary-comment-help">기록을 남기면, 당신을 위한 짧은 메시지가 도착해요.</p>
            </>
          )}
        </div>
      </section>
      <section className="diary-card diary-summary" aria-labelledby={`${id}-summary`}>
        <header className="diary-note-header">
          <h2 id={`${id}-summary`}><Icon name="note" size={18} />{isToday ? '오늘의 기록 요약' : '그날의 기록 요약'}</h2>
        </header>
        {entry ? (
          <div className="diary-summary-content">
            <p>{entry.summary}</p>
            <span className="diary-saved-mood" data-mood={entry.emotion}>
              <MoodFace emotion={entry.emotion} size={20} />{entry.emotion}
            </span>
          </div>
        ) : <p className="diary-note-muted diary-summary-empty">{
          loading ? '기록을 불러오는 중이에요…' : loadError ? '기록을 불러오지 못했어요.' : '아직 저장된 기록이 없어요.'
        }</p>}
        <div className="diary-recommendation">
          <h3><Icon name="sprout" size={16} />{isToday ? '내일의 추천 태그' : '다음 날 추천 태그'}</h3>
          {loadError ? <p className="diary-note-muted">기록을 불러오면 추천 태그를 확인할 수 있어요.</p>
            : loading || !result ? <p className="diary-note-muted">추천 태그를 불러오는 중이에요…</p>
            : result.kind === 'error' ? <div className="diary-recommendation-error">
              <p className="diary-note-muted">추천 태그를 불러오지 못했어요.</p>
              <button className="diary-text-button" type="button" onClick={() => setRetry((value) => value + 1)}>다시 시도</button>
            </div>
            : mood ? <div className="diary-recommendation-row">
              <button className="diary-recommended-mood" data-mood={mood} type="button" aria-pressed={chosen === mood}
                title={`${mood} 감정 선택`} disabled={disabled} onClick={() => onChoose(mood)}>
                <MoodFace emotion={mood} size={22} />{mood}
                {chosen === mood && <Icon name="check" size={13} />}
              </button>
              <span className="diary-note-muted">기록에 가장 자주 나온 감정이에요.</span>
            </div>
            : <p className="diary-note-muted">기록이 쌓이면 자주 느낀 감정을 알려드려요.</p>}
        </div>
      </section>
    </aside>
  )
}
