import { HubApp, statusLabel } from '../data'
import { AppCard } from './AppCard'

type Props = { apps: HubApp[]; mode: 'cover' | 'main'; onLaunch: (app: HubApp) => void }
export function WidgetPreview({ apps, mode, onLaunch }: Props) {
 return <section className={`widget ${mode}`}><div className="widget-head"><span>{mode === 'cover' ? '커버 위젯 · 2×2' : '메인 위젯 · 4×2'}</span><i>HERDR</i></div>{mode === 'cover' ? <div className="widget-grid">{apps.slice(0,4).map(a => <AppCard app={a} onLaunch={onLaunch} compact key={a.id}/>)}</div> : <div className="main-widget-grid">{apps.map(a => <div className="main-widget-row" key={a.id}><b>{a.name}</b><span className={`mini-dot status-${a.status}`}/><span>{statusLabel[a.status]}</span></div>)}</div>}</section>
}
