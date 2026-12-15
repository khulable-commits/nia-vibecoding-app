export function RouteGuide() {
 const steps = [['서울역 1번 출구','도보 5분'],['4호선 승강장','대기 4분'],['사당역','환승 · 도보 3분'],['강남역 · 신분당선','환승 · 도보 5분'],['판교역 1번 출구','도착']]
 return <section className="panel route-guide" aria-labelledby="guide-title"><div className="section-head"><div><p className="eyebrow">선택 경로</p><h2 id="guide-title">환승 가이드</h2></div><span className="badge primary">총 52분</span></div><ol>{steps.map(([place, walk], i) => <li key={place}><span className="step-no tabular">0{i + 1}</span><div><strong>{place}</strong><small>{walk}</small></div></li>)}</ol><div className="schematic" aria-label="서울역에서 판교역으로 이어지는 노선도"><span>서울역</span><i/><span>사당·강남</span><i/><span>판교역</span></div></section>
}
