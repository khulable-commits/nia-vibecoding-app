import { useState } from 'react'
import { Icon } from './Icon'
import { api } from '../lib/api'
export type Tab = 'diary' | 'stats'
interface Props {
  tab: Tab
  onTab: (tab: Tab) => void
  onMessage: (text: string) => void
}
export default function Header({ tab, onTab, onMessage }: Props) {
  const [exporting, setExporting] = useState(false)
  async function exportEntries() {
    setExporting(true)
    try {
      const result = await api('export')
      if (!result.ok) throw new Error()
      const data = await result.json()
      if (!Array.isArray(data.entries)) throw new Error()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = '하루결-전체기록.json'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
      onMessage(`기록 ${data.entries.length}건을 JSON 파일로 내보냈어요.`)
    } catch {
      onMessage('기록을 내보내지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setExporting(false)
    }
  }
  return <header className="topbar">
    <div className="frame topbar-inner">
      <a className="brand" href="#main" onClick={() => onTab('diary')} aria-label="하루결 일기로 이동">
        <span className="brand-icon"><Icon name="book" size={25} /></span>
        <span className="brand-name">하루결</span>
      </a>
      <span className="brand-divider" aria-hidden="true" />
      <nav className="topnav" aria-label="주 메뉴">
        {(['diary', 'stats'] as const).map(item => <button key={item}
          className={tab === item ? 'nav-item current' : 'nav-item'}
          aria-current={tab === item ? 'page' : undefined}
          onClick={() => onTab(item)}>
          <Icon name={item === 'diary' ? 'journal' : 'chart'} size={17} />
          {item === 'diary' ? '일기' : '통계'}
        </button>)}
      </nav>
      <button className="export-button" aria-label="전체 기록 JSON으로 내보내기" onClick={exportEntries} disabled={exporting}>
        <Icon name="download" size={16} />
        <span>{exporting ? '준비 중…' : '기록 내보내기'}</span>
      </button>
    </div>
  </header>
}
