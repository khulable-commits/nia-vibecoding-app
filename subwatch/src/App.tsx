import { useEffect, useState, useRef } from 'react'
import { Header, type Section } from './components/Header'
import { Overview } from './components/Overview'
import { Breakdown } from './components/Breakdown'
import { SubscriptionList } from './components/SubscriptionList'
import { SubscriptionModal } from './components/SubscriptionModal'
import { Icon } from './components/Icon'
import { effectiveDate, isTrial, summarize, type Subscription } from './lib/subscriptions'
import { useWorkspace } from './lib/storage'
import './index.css'
import './components/list-layout.css'
export default function App() {
  const {items, setItems, theme, setTheme, storageMessage} = useWorkspace()
  const [section, setSection] = useState<Section>('overview')
  const [editor, setEditor] = useState<Subscription | 'new' | null>(null)
  const [notice, setNotice] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const [, refreshDay] = useState('')
  useEffect(() => {
    document.title = 'SubWatch — 구독·정기결제 관리기'
    const interval = setInterval(() => refreshDay(new Date().toDateString()), 60_000)
    return () => { clearInterval(interval); clearTimeout(timer.current) }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])
  const announce = (message: string) => {
    setNotice(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNotice(''), 2800)
  }
  const navigate = (which: Section) => {
    setSection(which)
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (which === 'overview') window.scrollTo({top:0, behavior})
    else document.getElementById(which)?.scrollIntoView({behavior, block:'start'})
  }
  const save = (value: Subscription) => {
    setItems(old => old.some(s => s.id === value.id)
      ? old.map(s => s.id === value.id ? value : s) : [...old, value])
    announce(editor === 'new' ? '새 구독을 추가했어요.' : '구독 정보를 수정했어요.')
    setEditor(null)
  }
  const remove = (id: string) => {
    setItems(old => old.filter(s => s.id !== id))
    setEditor(null)
    announce('구독을 삭제했어요.')
  }
  const toggleCancelled = (id: string) => {
    const item = items.find(s => s.id === id)
    setItems(old => old.map(s => {
      if (s.id !== id) return s
      if (s.cancelled) return {...s, cancelled:false}
      return {...s, cancelled:true, nextDate:effectiveDate(s), trialEnd:isTrial(s) ? s.trialEnd : ''}
    }))
    announce(item?.cancelled ? '해지 예정을 취소했어요.' : '이번 결제 후 종료하도록 설정했어요.')
  }
  return <>
    <Header theme={theme} onTheme={setTheme} section={section} onNavigate={navigate}/>
    <main className="workspace">
      <Overview totals={summarize(items)} count={items.length}/>
      <Breakdown items={items}/>
      <div id="subscriptions"><SubscriptionList items={items} onAdd={() => setEditor('new')}
        onEdit={setEditor} onToggle={toggleCancelled}/></div>
      <footer className="page-footer"><strong>SubWatch</strong>
        <span>개인 구독 워크스페이스</span><span className="sample-note">초기 구독은 모두 가상의 샘플입니다.</span>
      </footer>
    </main>
    {storageMessage && <div className="storage-note" role="status">{storageMessage}</div>}
    {editor !== null && <SubscriptionModal item={editor === 'new' ? null : editor}
      onClose={() => setEditor(null)} onSave={save} onDelete={remove}/>}
    <div className={'toast' + (notice ? ' visible' : '')} role="status" aria-live="polite">
      {notice && <><Icon name="check" size={16}/>{notice}</>}
    </div>
  </>
}
