import { useEffect, useState } from 'react'
import { api } from './lib/api'
import { seedTimetable, type TimetableSeed } from './data/timetable'
import { weatherSnapshot, type WeatherInfo } from './data/weather'
import { Countdown } from './components/Countdown'
import { WeatherCards } from './components/WeatherCards'
import { TimetableBoard } from './components/TimetableBoard'
import { Checklist } from './components/Checklist'
import { RouteGuide } from './components/RouteGuide'
import { RouteMap } from './components/RouteMap'
type Settings = { origin: string; destination: string; commute_time: string; last_train_alert: string }
const defaultSettings: Settings = { origin: '서울역', destination: '판교역', commute_time: '07:30', last_train_alert: '23:00' }
const timeToSeconds = (time: string) => { const [h, m] = time.split(':').map(Number); return h * 3600 + m * 60 }
const format = (seconds: number) => { const safe = Math.max(0, seconds); return `${String(Math.floor(safe / 3600)).padStart(2, '0')}:${String(Math.floor(safe % 3600 / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}` }
export default function App() {
  const [items, setItems] = useState<TimetableSeed[]>(seedTimetable)
  const [settings, setSettings] = useState<Settings>(defaultSettings)
  const [weather, setWeather] = useState<WeatherInfo[]>([])
  const [now, setNow] = useState(new Date())
  const [saving, setSaving] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer) }, [])
  useEffect(() => {
    Promise.all([api('timetable').then(r => r.ok ? r.json() : []), api('settings').then(r => r.ok ? r.json() : defaultSettings)])
      .then(([remote, config]) => { if (remote.length) setItems(remote); setSettings(config) })
      .catch(() => setError('저장된 정보를 불러오지 못해 기본 시간표를 표시하고 있어요.'))
    setWeather(weatherSnapshot.items)
  }, [])
  const seoulTime = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour12: false })
  const todaySeconds = timeToSeconds(seoulTime)
  const commuteItems = items.filter(i => i.period === '출근' && i.departure >= settings.commute_time).sort((a, b) => a.departure.localeCompare(b.departure))
  const futureTrains = commuteItems.filter(i => timeToSeconds(i.departure) > todaySeconds)
  const next = futureTrains[0] || commuteItems[0]
  const nextIsTomorrow = futureTrains.length === 0 && Boolean(next)
  const fallbackToCommuteTime = !next
  const nextRemaining = next ? timeToSeconds(next.departure) - todaySeconds + (nextIsTomorrow ? 86400 : 0) : timeToSeconds(settings.commute_time) - todaySeconds + (todaySeconds >= timeToSeconds(settings.commute_time) ? 86400 : 0)
  const configuredLastSeconds = timeToSeconds(settings.last_train_alert)
  const lastHasPassed = todaySeconds >= configuredLastSeconds
  const lastRemaining = configuredLastSeconds - todaySeconds
  const change = async (method: 'POST'|'PUT'|'DELETE', path: string, payload?: unknown) => {
    setSaving(true)
    try {
      const res = await api(path, { method, headers: payload ? { 'Content-Type': 'application/json' } : undefined, body: payload ? JSON.stringify(payload) : undefined })
      if (!res.ok) throw new Error()
      if (method === 'DELETE') setItems(v => v.filter(item => item.id !== Number(path.split('/').pop())))
      else { const value = await res.json(); setItems(v => method === 'POST' ? [...v, value] : v.map(item => item.id === value.id ? value : item)) }
    } catch { setError('저장에 실패했어요. 잠시 후 다시 시도해 주세요.') } finally { setSaving(false) }
  }
  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    try {
      const res = await api('settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) })
      if (!res.ok) throw new Error()
      setShowSettings(false)
    } catch { setError('설정을 저장하지 못했어요.') } finally { setSaving(false) }
  }
  const weatherReady = weather.length ? { ...weatherSnapshot, items: weather } : weatherSnapshot
  return <div className="app-shell">
    <header className="topbar"><div><p className="eyebrow">{settings.origin} → {settings.destination}</p><h1>출근길 대시보드</h1></div><nav aria-label="화면 바로가기"><a href="#timetable">시간표</a><a href="#route-map">노선</a><a href="#checklist">준비물</a><a href="#guide">환승</a></nav></header>
    <main>
      <section className="hero-grid"><Countdown remaining={format(nextRemaining)} nextTime={next?.departure || settings.commute_time} isTomorrow={nextIsTomorrow || fallbackToCommuteTime} origin={settings.origin} destination={settings.destination} lastTime={settings.last_train_alert} lastHasPassed={lastHasPassed} lastRemaining={format(lastRemaining)} onSettings={() => setShowSettings(true)} /><WeatherCards snapshot={weatherReady} /></section>
      {error && <p className="app-error" role="status">{error}</p>}
      <div id="timetable"><TimetableBoard items={items} saving={saving} onCreate={item => change('POST', 'timetable', item)} onUpdate={item => change('PUT', `timetable/${item.id}`, item)} onDelete={id => change('DELETE', `timetable/${id}`)} /></div>
      <section className="bottom-grid"><div id="checklist"><Checklist weather={weatherReady.items} /></div><div id="guide"><RouteGuide /></div></section>
      <RouteMap origin={settings.origin} destination={settings.destination} />
    </main>
    {showSettings && <div className="sheet-backdrop" role="presentation" onMouseDown={() => setShowSettings(false)}><form className="settings-sheet" aria-label="출퇴근 설정" onMouseDown={e => e.stopPropagation()} onSubmit={saveSettings}><div className="sheet-handle"/><div className="section-head"><div><p className="eyebrow">개인 설정</p><h2>출퇴근 기준</h2></div><button className="icon-button" type="button" onClick={() => setShowSettings(false)} aria-label="설정 닫기">×</button></div><label>출발역<input value={settings.origin} required onChange={e => setSettings({ ...settings, origin: e.target.value })}/></label><label>도착역<input value={settings.destination} required onChange={e => setSettings({ ...settings, destination: e.target.value })}/></label><label>출근 시각<input type="time" value={settings.commute_time} onChange={e => setSettings({ ...settings, commute_time: e.target.value })}/></label><label>막차 알림 시각<input type="time" value={settings.last_train_alert} onChange={e => setSettings({ ...settings, last_train_alert: e.target.value })}/></label><button className="solid-button press" disabled={saving}>{saving ? '저장 중' : '설정 저장'}</button></form></div>}
  </div>
}
