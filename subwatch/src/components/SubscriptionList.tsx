import { useId, useState } from 'react'
import { CATEGORIES, daysUntil, effectiveDate, isTrial, money, monthly } from '../lib/subscriptions'
import type { Category, Subscription } from '../lib/subscriptions'
import { Icon } from './Icon'
import './subscriptions.css'
type ListProps = {
  items: Subscription[]
  onAdd: () => void
  onEdit: (item: Subscription) => void
  onToggle: (id: string) => void
}
type SortOrder = 'date' | 'amount' | 'name'
const categoryStyles: Record<Category, { icon: string; tone: string }> = {
  영상: { icon: 'video', tone: 'video' },
  음악: { icon: 'music', tone: 'music' },
  클라우드: { icon: 'cloud', tone: 'cloud' },
  AI: { icon: 'sparkles', tone: 'ai' },
  멤버십: { icon: 'box', tone: 'membership' },
  뉴스: { icon: 'news', tone: 'news' },
}
const displayDate = (date: string) => date.replace(/-/g, '.')
const dayLabel = (days: number) => days === 0 ? 'D-day' : days > 0 ? `D-${days}` : `D+${Math.abs(days)}`
const dueLabel = (days: number) => days === 0 ? '오늘 결제' : days < 0 ? `${Math.abs(days)}일 경과` : days <= 3 ? `${days}일 후 결제 · 결제 임박` : `${days}일 후 결제`
function Toggle({ checked, onChange, label, accessibleLabel }: {
  checked: boolean
  onChange: () => void
  label: string
  accessibleLabel?: string
}) {
  return (
    <label className="sw-toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} aria-label={accessibleLabel} />
      <span className="sw-toggle-track" aria-hidden="true" />
      <span>{label}</span>
    </label>
  )
}
function SubscriptionCard({ item, onEdit, onToggle }: {
  item: Subscription
  onEdit: ListProps['onEdit']
  onToggle: ListProps['onToggle']
}) {
  const category = categoryStyles[item.category]
  const date = effectiveDate(item)
  const days = daysUntil(date)
  const trial = isTrial(item)
  const dueTone = days < 0 ? 'past' : days <= 3 ? 'urgent' : days <= 7 ? 'soon' : 'normal'
  return (
    <article className={`sw-sub-card${item.cancelled ? ' sw-sub-card--cancelled' : ''}`}>
      <div className="sw-sub-card-header">
        <span className={`sw-sub-tile sw-sub-tile--${category.tone}`} aria-hidden="true">
          <Icon name={category.icon} size={19} />
        </span>
        <div className="sw-sub-identity">
          <h3>{item.name}</h3>
          <span>{item.category}</span>
        </div>
        <div className="sw-sub-card-actions">
          <button className="sw-icon-button" type="button" onClick={() => onEdit(item)} aria-label={`${item.name} 수정`} title="구독 수정">
            <Icon name="more" size={19} />
          </button>
        </div>
      </div>
      <p className="sw-sub-price"><strong>{money(item.amount)}</strong><span> / {item.cycle}</span></p>
      <div className="sw-sub-card-details">
        <div className="sw-sub-card-meta">
          <span className="sw-sub-date">
            <span aria-hidden="true"><Icon name="calendar" size={15} /></span>
            <span>다음 결제</span>
            <time dateTime={date}>{displayDate(date)}</time>
          </span>
          <span className={`sw-sub-due sw-sub-due--${dueTone}`} title={dueLabel(days)}>
            {dayLabel(days)}
            {dueTone === 'urgent' && <span className="sw-sub-due-note">{days === 0 ? '오늘 결제' : '임박'}</span>}
          </span>
        </div>
        {trial && (
          <div className="sw-sub-note sw-sub-note--trial">
            <span aria-hidden="true"><Icon name="clock" size={13} /></span>
            <span>무료체험 {dayLabel(daysUntil(item.trialEnd || date))} (종료 후 월 {money(monthly(item))})</span>
          </div>
        )}
        <div className="sw-sub-card-footer">
          <span className={`sw-sub-status${item.cancelled ? ' sw-sub-status--cancelled' : trial ? ' sw-sub-status--trial' : ''}`}>
            <span aria-hidden="true" />{item.cancelled ? '해지 예정' : trial ? '무료체험' : '활성'}
          </span>
          {item.cancelled && <span className="sw-sub-cancel-note">이번 결제 후 종료</span>}
          <Toggle checked={item.cancelled} onChange={() => onToggle(item.id)} label="해지 예정" accessibleLabel={`${item.name} 해지 예정`} />
        </div>
      </div>
    </article>
  )
}
export function SubscriptionList({ items, onAdd, onEdit, onToggle }: ListProps) {
  const headingId = useId()
  const [category, setCategory] = useState<Category | ''>('')
  const [sort, setSort] = useState<SortOrder>('date')
  const [includeCancelled, setIncludeCancelled] = useState(true)
  const visibleItems = items
    .filter(item => (!category || item.category === category) && (includeCancelled || !item.cancelled))
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name, 'ko')
      if (sort === 'amount') return b.amount - a.amount || byName
      if (sort === 'name') return byName
      const dateA = effectiveDate(a)
      const dateB = effectiveDate(b)
      const pastDifference = Number(daysUntil(dateA) < 0) - Number(daysUntil(dateB) < 0)
      return pastDifference || dateA.localeCompare(dateB) || byName
    })
  const clearFilters = () => {
    setCategory('')
    setIncludeCancelled(true)
  }
  return (
    <section className="sw-subscriptions" aria-labelledby={headingId}>
      <div className="sw-section-header">
        <div>
          <p className="sw-section-eyebrow">SUBSCRIPTIONS</p>
          <div className="sw-section-title">
            <h2 id={headingId}>내 구독 목록</h2>
            <span className="sw-sub-count" aria-live="polite">
              {visibleItems.length}{visibleItems.length !== items.length ? ` / ${items.length}` : '개'}
            </span>
          </div>
        </div>
        <button className="sw-sub-button sw-sub-button--primary" type="button" onClick={onAdd}>
          <Icon name="plus" size={16} /> 구독 추가
        </button>
      </div>
      <div className="sw-sub-toolbar">
        <div className="sw-sub-selects">
          <div className="sw-sub-select">
            <span className="sw-sub-select-icon" aria-hidden="true"><Icon name="filter" size={15} /></span>
            <select value={category} onChange={event => setCategory(event.target.value as Category | '')} aria-label="카테고리 필터">
              <option value="">전체 카테고리</option>
              {CATEGORIES.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
            <span className="sw-sub-select-chevron" aria-hidden="true"><Icon name="chevron" size={14} /></span>
          </div>
          <div className="sw-sub-select">
            <span className="sw-sub-select-icon" aria-hidden="true"><Icon name="sort" size={15} /></span>
            <select value={sort} onChange={event => setSort(event.target.value as SortOrder)} aria-label="구독 정렬">
              <option value="date">결제일 임박순</option>
              <option value="amount">금액 높은순</option>
              <option value="name">이름순</option>
            </select>
            <span className="sw-sub-select-chevron" aria-hidden="true"><Icon name="chevron" size={14} /></span>
          </div>
        </div>
        <Toggle checked={includeCancelled} onChange={() => setIncludeCancelled(current => !current)} label="해지 예정 포함" />
      </div>
      {visibleItems.length ? (
        <div className="sw-sub-grid">
          {visibleItems.map(item => <SubscriptionCard key={item.id} item={item} onEdit={onEdit} onToggle={onToggle} />)}
        </div>
      ) : (
        <div className="sw-sub-empty">
          <span className="sw-sub-empty-icon" aria-hidden="true"><Icon name="layers" size={24} /></span>
          <h3>{items.length ? '조건에 맞는 구독이 없습니다' : '등록된 구독이 없습니다'}</h3>
          <p>{items.length ? '카테고리를 바꾸거나 해지 예정 구독을 포함해 보세요.' : '첫 구독을 등록하고 결제일을 관리해 보세요.'}</p>
          {items.length ? (
            <button className="sw-sub-button sw-sub-button--secondary" type="button" onClick={clearFilters}>필터 초기화</button>
          ) : (
            <button className="sw-sub-button sw-sub-button--primary" type="button" onClick={onAdd}><Icon name="plus" size={16} /> 구독 추가</button>
          )}
        </div>
      )}
    </section>
  )
}
