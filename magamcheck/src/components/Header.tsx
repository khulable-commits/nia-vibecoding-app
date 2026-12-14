import Icon from './Icon'
import { longDate } from '../lib/events'

export function BrandMark({ small = false }: { small?: boolean }) {
  return <svg width={small ? 23 : 35} height={small ? 23 : 35} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="4.5" y="6.5" width="30" height="29.5" rx="6" fill="currentColor"/>
    <path d="M12 4.5v7m15-7v7" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round"/>
    <path d="M5 15.2h29" stroke="var(--color-primary)" strokeWidth="2.1"/>
    <path d="m12.5 24.5 4.7 4.2 9.5-9.7" stroke="var(--color-primary)" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

export default function Header({ today }: { today: string }) {
  return <header className="topbar">
    <div className="page-width topbar-inner">
      <div className="brand"><BrandMark/><span>마감체크</span></div>
      <div className="brand-desc">이벤트 관리 대시보드</div>
      <div className="header-date"><Icon name="calendar" size={16}/><time dateTime={today}>{longDate(today)}</time></div>
    </div>
  </header>
}
