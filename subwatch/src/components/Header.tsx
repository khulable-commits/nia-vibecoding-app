import { Icon } from './Icon'

export type Section = 'overview' | 'spending' | 'subscriptions'
interface Props {
  theme: 'light' | 'dark'
  onTheme: (theme: 'light' | 'dark') => void
  section: Section
  onNavigate: (section: Section) => void
}

export function Brand() {
  return <span className="brand"><span className="brand-icon">
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="m5 11 11-5 11 5-11 5z" fill="white"/>
      <path d="m5 16 11 5 11-5M5 21l11 5 11-5" stroke="white" strokeWidth="2.5" strokeLinejoin="round"/>
    </svg>
  </span>SubWatch</span>
}

export function Header({theme, onTheme, section, onNavigate}: Props) {
  const tabs: {id: Section; label: string; icon: string}[] = [
    {id:'overview', label:'대시보드', icon:'grid'},
    {id:'spending', label:'지출 분석', icon:'pie'},
    {id:'subscriptions', label:'구독 목록', icon:'layers'},
  ]
  return <header className="topbar"><div className="topbar-inner">
    <a className="brand-link" href="#overview" aria-label="SubWatch 대시보드" onClick={e => {
      e.preventDefault(); onNavigate('overview')
    }}><Brand/></a>
    <span className="nav-divider"/>
    <nav aria-label="주요 메뉴">{tabs.map(tab => <button type="button" key={tab.id}
      className={'nav-item' + (section === tab.id ? ' selected' : '')}
      aria-current={section === tab.id ? 'location' : undefined} onClick={() => onNavigate(tab.id)}>
      <Icon name={tab.icon} size={15}/><span>{tab.label}</span>
    </button>)}</nav>
    <div className="theme-control" role="group" aria-label="화면 테마">
      <button className={theme === 'light' ? 'chosen' : ''} aria-label="라이트 테마" title="라이트 테마"
        aria-pressed={theme === 'light'} onClick={() => onTheme('light')}><Icon name="sun" size={16}/></button>
      <button className={theme === 'dark' ? 'chosen' : ''} aria-label="다크 테마" title="다크 테마"
        aria-pressed={theme === 'dark'} onClick={() => onTheme('dark')}><Icon name="moon" size={15}/></button>
    </div>
  </div></header>
}
