import { useEffect, useState } from 'react'
import Header, { type Tab } from './components/Header'
import JournalHero from './components/JournalHero'
import CalendarStrip from './components/CalendarStrip'
import Diary from './components/Diary'
import Stats from './components/Stats'
import { Icon } from './components/Icon'
import { localDate } from './lib/journal'
import { useJournal } from './lib/useJournal'
import './index.css'

export default function App() {
  const journal = useJournal()
  const today = localDate()
  const [day, setDay] = useState(today)
  const [tab, setTab] = useState<Tab>('diary')
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(id)
  }, [toast])
  function chooseDay(value: string) {
    setDay(value)
    setTab('diary')
  }
  return <>
    <Header tab={tab} onTab={setTab} onMessage={setToast} />
    <main id="main" className="workspace frame">
      <JournalHero />
      <CalendarStrip day={day} today={today} entries={journal.entries} onSelect={chooseDay} />
      <div hidden={tab !== 'diary'} className={tab === 'diary' ? 'page-enter' : ''}>
        <Diary day={day} today={today} journal={journal} />
      </div>
      {tab === 'stats' && <div className="page-enter"><Stats today={today} revision={journal.revision} /></div>}
      <footer className="page-footer">
        <span><Icon name="feather" size={15} />하루결 · 나를 돌아보는 작은 습관</span>
        <small>HARUGYEOL &nbsp; / &nbsp; DAILY JOURNAL</small>
      </footer>
    </main>
    {toast && <div className="app-toast" role="status">{toast}</div>}
  </>
}
