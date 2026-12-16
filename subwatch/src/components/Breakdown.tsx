import { useState } from 'react'
import { CATEGORIES, categoryTotals, money, type Category, type Subscription } from '../lib/subscriptions'
import './breakdown.css'

const colors: Record<Category,string> = {
  영상:'var(--cat-video)', 음악:'var(--cat-music)', 클라우드:'var(--cat-cloud)',
  AI:'var(--cat-ai)', 멤버십:'var(--cat-member)', 뉴스:'var(--cat-news)',
}

export function Breakdown({items}: {items: Subscription[]}) {
  const [pinned, setPinned] = useState<Category|null>(null)
  const [hovered, setHovered] = useState<Category|null>(null)
  const totals = categoryTotals(items)
  const total = Object.values(totals).reduce((a,b) => a+b, 0)
  const active = hovered || pinned
  const circumference = 2 * Math.PI * 59
  let offset = 0
  return <section id="spending" className="breakdown" aria-labelledby="breakdown-title">
    <div className="breakdown-text">
      <p className="eyebrow">SPENDING BREAKDOWN</p>
      <h2 id="breakdown-title">카테고리별 지출</h2>
      <p className="breakdown-description">어디에 얼마나 쓰고 있는지<br/>한눈에 확인하세요.</p>
      <span className="basis-label"><i/>월간 환산 기준</span>
    </div>
    <div className="donut-wrap">
      <svg viewBox="0 0 152 152" role="img" aria-label={`카테고리별 지출 비중, 월간 합계 ${money(total)}`}>
        <circle cx="76" cy="76" r="59" fill="none" stroke="var(--surface-alt)" strokeWidth="21"/>
        {CATEGORIES.map(cat => {
          const length = total > 0 ? totals[cat] / total * circumference : 0
          const start = offset
          offset += length
          if (!length) return null
          const drawn = Math.max(length - Math.min(2.1, length * .12), .001)
          return <circle key={cat} cx="76" cy="76" r="59" fill="none" stroke={colors[cat]}
            strokeWidth="21" strokeDasharray={`${drawn} ${circumference-drawn}`}
            strokeDashoffset={-start} transform="rotate(-90 76 76)" opacity={!active || active === cat ? 1 : .24}
            onMouseEnter={() => setHovered(cat)} onMouseLeave={() => setHovered(null)}>
            <title>{cat}: {money(totals[cat])}</title>
          </circle>
        })}
      </svg>
      <div className="donut-label"><span>{active || '월간 합계'}</span>
        <strong>{Math.round(active ? totals[active] : total).toLocaleString('ko-KR')}</strong><small>원</small></div>
    </div>
    <div className="legend" aria-label="카테고리별 월간 환산 금액">
      {CATEGORIES.map(cat => <button type="button" key={cat} className={'legend-item' + (pinned === cat ? ' pinned' : '')}
        onMouseEnter={() => setHovered(cat)} onMouseLeave={() => setHovered(null)}
        onClick={() => setPinned(v => v === cat ? null : cat)} aria-pressed={pinned === cat}
        aria-label={`${cat} ${money(totals[cat])}, 비중 ${(total ? totals[cat] * 100 / total : 0).toFixed(1)}퍼센트`}>
        <span className="legend-name"><i style={{background: colors[cat]}}/>{cat}</span>
        <span className="legend-amount">{money(totals[cat])}</span>
        <span className="legend-percentage">{(total ? totals[cat] / total * 100 : 0).toFixed(1)}%</span>
      </button>)}
      {total === 0 && <p className="no-spending">아직 유료 구독 지출이 없습니다.</p>}
    </div>
  </section>
}
