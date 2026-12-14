import { useEffect, useState } from 'react'
import { kstToday } from './lib/events'
import { useEvents } from './lib/useEvents'
import Header, { BrandMark } from './components/Header'
import Summary from './components/Summary'
import Icon from './components/Icon'
import EventBoard from './components/events/EventBoard'
import './index.css'

export default function App() {
  const [today, setToday] = useState(kstToday)
  const [createOpen, setCreateOpen] = useState(false)
  const { events, loading, error, notice, load, save, remove, updateStatus } = useEvents()

  useEffect(() => {
    document.title = '마감체크 · 이벤트 대시보드'
    const update = () => setToday(kstToday())
    const timer = window.setInterval(update, 10000)
    window.addEventListener('focus', update)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update) }
  }, [])

  return <>
    <a className="skip-link" href="#main">본문으로 바로가기</a>
    <Header today={today}/>
    <main className="page-width dashboard" id="main">
      <Summary events={events} today={today} onCreate={() => setCreateOpen(true)}
        loading={loading} unavailable={!!error}/>
      {loading ? <section className="board-state" role="status">
        <span className="spinner"/>이벤트를 불러오고 있어요.
      </section> : error ? <section className="board-state" role="alert">
        <Icon name="alert" size={26}/><h2>이벤트 목록을 불러올 수 없어요</h2><p>{error}</p>
        <button className="retry-button" onClick={() => void load()}><Icon name="refresh"/>다시 불러오기</button>
      </section> : <EventBoard events={events} today={today} createOpen={createOpen}
        onCloseCreate={() => setCreateOpen(false)} onOpenCreate={() => setCreateOpen(true)}
        onSave={save} onDelete={remove} onStatus={updateStatus}/>}
    </main>
    <footer className="page-width page-foot">
      <div><BrandMark small/><b>마감체크</b></div>
      <span>날짜 기준 · 한국 표준시(KST)</span>
    </footer>
    <div role="status" aria-live="polite" className={notice ? 'app-notice is-visible' : 'app-notice'}>
      {notice && <><Icon name="check-circle" size={17}/>{notice}</>}
    </div>
  </>
}
