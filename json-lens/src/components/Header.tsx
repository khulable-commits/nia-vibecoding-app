import { Icon, Logo } from './Icons'
export default function Header({theme,onTheme,onCompare}:{theme:'light'|'dark';onTheme:()=>void;onCompare:()=>void}) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform)
  return <header className="topbar"><div className="page-width header-inner">
    <div className="brand"><Logo/><span>JsonLens</span></div>
    <span className="brand-subtitle">JSON 워크스페이스</span>
    <div className="header-actions">
      <button className="theme-button" aria-label={theme === 'light' ? '다크 테마로 전환' : '라이트 테마로 전환'}
        title={theme === 'light' ? '다크 테마로 전환' : '라이트 테마로 전환'} onClick={onTheme}>
        <Icon name={theme === 'light'?'sun':'moon'} size={16}/><span>{theme === 'light'?'라이트':'다크'}</span>
      </button>
      <button className="primary compare" onClick={onCompare}><Icon name="compare" size={16}/>비교하기
        <kbd>{mac?'⌘':'Ctrl'} ↵</kbd>
      </button>
    </div>
  </div></header>
}
