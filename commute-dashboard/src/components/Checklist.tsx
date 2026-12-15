import { useEffect, useMemo, useState } from 'react'
import type { WeatherInfo } from '../data/weather'
import { dustLabel } from '../data/weather'
const base = ['사원증', '노트북', '보조배터리', '이어폰']
export function Checklist({ weather }: { weather: WeatherInfo[] }) {
 const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }); const [checked, setChecked] = useState<string[]>([])
 const items = useMemo(() => { const rainy = weather.some(w => w.rain >= 50); const dusty = weather.some(w => dustLabel(w.pm10) === '나쁨'); const day = new Date().getDay(); return [...base, ...(rainy ? ['우산'] : []), ...(dusty ? ['KF94 마스크'] : []), ...(day === 1 ? ['주간보고 자료'] : []), ...(day === 5 ? ['여분 마스크'] : [])] }, [weather])
 useEffect(() => { try { setChecked(JSON.parse(localStorage.getItem(`commute-check-${today}`) || '[]')) } catch { setChecked([]) } }, [today])
 useEffect(() => { localStorage.setItem(`commute-check-${today}`, JSON.stringify(checked.filter(x => items.includes(x)))) }, [checked, items, today])
 const toggle = (item: string) => setChecked(v => v.includes(item) ? v.filter(x => x !== item) : [...v, item]); const ratio = items.length ? Math.round(checked.filter(x => items.includes(x)).length / items.length * 100) : 0
 return <section className="panel checklist" aria-labelledby="check-title"><div className="section-head"><div><p className="eyebrow">오늘의 준비</p><h2 id="check-title">준비물 체크</h2></div><strong className="tabular">{ratio}%</strong></div><div className="progress"><i style={{ width: `${ratio}%` }} /></div><div className="check-list">{items.map(item => <label key={item}><input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /><span>{item}</span></label>)}</div></section>
}
