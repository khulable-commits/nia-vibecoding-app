type Props = { origin: string; destination: string }
export function RouteMap({ origin, destination }: Props) {
  const stops = [
    { name: origin, detail: '출발', className: 'route-stop-start' },
    { name: '사당역 · 강남역', detail: '환승 · 도보 8분', className: 'route-stop-transfer' },
    { name: destination, detail: '도착', className: 'route-stop-end' },
  ]
  return <section id="route-map" className="panel route-map" aria-labelledby="map-title">
    <div className="section-head">
      <div><p className="eyebrow">환승 흐름</p><h2 id="map-title">노선 한눈에</h2></div>
      <span className="badge primary">참고용</span>
    </div>
    <div className="route-schematic" role="img" aria-label={`${origin}에서 사당역·강남역을 거쳐 ${destination}으로 이동하는 참고용 노선도`}>
      <svg viewBox="0 0 360 120" preserveAspectRatio="none" aria-hidden="true">
        <path className="route-line" d="M36 62 H324" />
        <path className="route-line route-line-dash" d="M36 62 H324" />
        <circle className="route-point" cx="36" cy="62" r="8" />
        <circle className="route-point route-point-transfer" cx="180" cy="62" r="9" />
        <circle className="route-point" cx="324" cy="62" r="8" />
      </svg>
      {stops.map(stop => <div key={stop.className} className={`route-stop ${stop.className}`}><strong>{stop.name}</strong><span>{stop.detail}</span></div>)}
      <div className="route-duration route-duration-first">지하철 구간</div>
      <div className="route-duration route-duration-last">환승 구간</div>
    </div>
    <p className="notice">주요 환승 지점을 잇는 참고용 노선 스키매틱입니다.</p>
  </section>
}
