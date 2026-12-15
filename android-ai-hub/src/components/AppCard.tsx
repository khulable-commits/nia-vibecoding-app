import { HubApp, statusLabel, relativeTime } from '../data'
type Props = { app: HubApp; onLaunch: (app: HubApp) => void; compact?: boolean }
export function AppCard({ app, onLaunch, compact = false }: Props) {
  return <button className={`app-card ${compact ? 'compact' : ''} status-${app.status}`} onClick={() => onLaunch(app)} aria-label={`${app.name}, ${statusLabel[app.status]}, ${relativeTime(app.lastEvent)}`}>
    <span className="app-mark" aria-hidden="true">{app.icon}</span>
    <span className="app-details">
      <span className="card-top"><strong>{app.name}</strong><span className="status-badge"><i className="status-dot" aria-hidden="true"/>{statusLabel[app.status]}</span></span>
      {!compact && <span className="app-meta">{relativeTime(app.lastEvent)} · 신뢰도 {app.confidence}</span>}
    </span>
    {!compact && <span className="launch-arrow" aria-hidden="true">↗</span>}
  </button>
}
