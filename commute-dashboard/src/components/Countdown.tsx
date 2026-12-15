type Props = { remaining: string; nextTime: string; isTomorrow: boolean; origin: string; destination: string; lastTime: string; lastRemaining: string; lastHasPassed: boolean; onSettings: () => void }
export function Countdown({ remaining, nextTime, isTomorrow, origin, destination, lastTime, lastRemaining, lastHasPassed, onSettings }: Props) {
  return <section className="countdown glass" aria-labelledby="countdown-title">
    <div className="section-head"><div><p className="eyebrow">오늘의 출발 안내</p><h2 id="countdown-title">다음 열차까지</h2></div><button className="icon-button press" aria-label="출퇴근 설정 열기" onClick={onSettings}>⚙</button></div>
    <div className="time-display tabular" aria-live="polite">{remaining}</div>
    <p className="next-line"><strong>{isTomorrow ? '내일 ' : ''}{nextTime}</strong> 출발 · {origin} → {destination}</p>
    <div className="last-train"><span className={`status-dot ${lastHasPassed ? 'muted-dot' : 'warning'}`} /><div><strong>{lastHasPassed ? '오늘 막차 지남' : `오늘 막차 ${lastTime}`}</strong>{!lastHasPassed && <span className="tabular"> · {lastRemaining} 남음</span>}<small>{lastHasPassed ? '내일 첫 열차 시간을 확인해 주세요.' : '막차 전 출발 시간을 확인해 주세요.'}</small></div></div>
  </section>
}
