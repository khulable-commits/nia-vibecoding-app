import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { EMOTIONS, localDate } from '../lib/journal'
import TrendChart, { EMOTION_COLORS, type TrendItem } from './TrendChart'
import { MoodFace } from './MoodFace'
import type { Emotion } from '../lib/journal'
import './stats.css'

interface Keyword    { word: string; count: number }

interface StatsData {
  days: number
  total: number
  streak: number
  topEmotion: Emotion | null
  distribution: Record<Emotion, number>
  trend: TrendItem[]
  keywords: Keyword[]
}

// Distribution bar
function DistributionBar({ distribution, total }: { distribution: Record<Emotion, number>; total: number }) {
  return (
    <div className="dist-list">
      {EMOTIONS.map(e => {
        const count = distribution[e] ?? 0
        const pct = total > 0 ? (count / total) * 100 : 0
        return (
          <div key={e} className="dist-row">
            <div className="dist-label">
              <MoodFace emotion={e} size={20} />
              <span>{e}</span>
            </div>
            <div className="dist-bar-wrap">
              <div
                className="dist-bar-fill"
                style={{ width: `${pct}%`, background: EMOTION_COLORS[e] }}
                role="meter"
                aria-label={`${e} ${count}회`}
                aria-valuenow={count}
                aria-valuemin={0}
                aria-valuemax={Math.max(1, total)}
              />
            </div>
            <span className="dist-count">{count}</span>
          </div>
        )
      })}
    </div>
  )
}

export default function Stats({ today, revision }: { today: string; revision: number }) {
  const [days, setDays] = useState<7 | 30>(7)
  const [data, setData] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const requestId = useRef(0)
  const load = useCallback(async () => {
    const current = ++requestId.current
    setLoading(true)
    setError(false)
    try {
      const end = today || localDate()
      const r = await api(`stats?days=${days}&end=${end}`)
      if (!r.ok) throw new Error()
      const json = await r.json()
      if (current === requestId.current) setData(json as StatsData)
    } catch {
      if (current === requestId.current) setError(true)
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [days, today, revision]) // revision triggers reload when entries change

  useEffect(() => {
    void load()
    return () => { requestId.current += 1 }
  }, [load])

  return (
    <section className="stats-root">
      <header className="stats-header">
        <p className="stats-eyebrow">MOOD INSIGHTS</p>
        <h2 className="stats-title">나의 감정 기록</h2>
        <div className="stats-period-toggle" role="group" aria-label="기간 선택">
          {([7, 30] as const).map(d => (
            <button
              key={d}
              className={`stats-period-btn${days === d ? ' active' : ''}`}
              onClick={() => setDays(d)}
              aria-pressed={days === d}
            >
              최근 {d}일
            </button>
          ))}
        </div>
      </header>

      {loading && (
        <div className="stats-loading" aria-live="polite" aria-busy="true">
          <div className="stats-skeleton" />
          <div className="stats-skeleton" style={{ width: '70%' }} />
          <div className="stats-skeleton" style={{ width: '85%' }} />
        </div>
      )}

      {!loading && error && (
        <div className="stats-error" role="alert">
          <p>통계를 불러오지 못했어요.</p>
          <button className="stats-retry-btn" onClick={load}>다시 시도</button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="stats-body">

          {/* Summary cards */}
          <div className="stats-cards">
            <div className="stats-card">
              <span className="stats-card-label">기록 수</span>
              <span className="stats-card-value">{data.total}<span className="stats-card-unit">일</span></span>
            </div>
            <div className="stats-card">
              <span className="stats-card-label">연속 기록</span>
              <span className="stats-card-value">{data.streak}<span className="stats-card-unit">일</span></span>
            </div>
            <div className="stats-card stats-card-emotion">
              <span className="stats-card-label">최다 감정</span>
              {data.topEmotion
                ? <span className="stats-card-value stats-card-top-emotion">
                    <MoodFace emotion={data.topEmotion} size={28} />
                    <span>{data.topEmotion}</span>
                  </span>
                : <span className="stats-card-value stats-card-none">—</span>
              }
            </div>
          </div>

          {/* Trend */}
          <div className="stats-section-card">
            <h3 className="stats-section-title">감정 흐름</h3>
            {data.trend.length === 0
              ? <p className="stats-empty-inline">기록이 없어요.</p>
              : <TrendChart trend={data.trend} />
            }
          </div>

          {/* Distribution */}
          <div className="stats-section-card">
            <h3 className="stats-section-title">감정 분포</h3>
            <DistributionBar distribution={data.distribution} total={data.total} />
          </div>

          {/* Keywords */}
          <div className="stats-section-card">
            <h3 className="stats-section-title">자주 쓴 단어</h3>
            {data.keywords.length === 0
              ? <p className="stats-empty-inline">기록이 없어요.</p>
              : (
                <div className="keywords-wrap">
                  {data.keywords.map((kw, i) => (
                    <span
                      key={kw.word}
                      className="keyword-chip"
                      style={{ '--kw-rank': i } as React.CSSProperties}
                      title={`${kw.count}회`}
                    >
                      {kw.word}
                      <span className="keyword-count">{kw.count}</span>
                    </span>
                  ))}
                </div>
              )
            }
          </div>

        </div>
      )}

      {!loading && !error && data && data.total === 0 && (
        <p className="stats-global-empty">아직 기록이 없어요. 첫 번째 하루를 남겨 보세요.</p>
      )}
    </section>
  )
}
