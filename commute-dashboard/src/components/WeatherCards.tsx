import type { WeatherSnapshot } from '../data/weather'
import { dustLabel } from '../data/weather'
export function WeatherCards({ snapshot }: { snapshot: WeatherSnapshot }) {
  return <section className="weather-grid" aria-label="서울과 판교 날씨">
    {snapshot.items.map(item => <article className="weather-card glass" key={item.city} aria-label={`${item.city} 날씨: 기온 ${item.temp}도, 체감 ${item.apparent}도, 강수 확률 ${item.rain}퍼센트, 미세먼지 ${dustLabel(item.pm10)}`}>
      <div className="weather-title"><span>{item.city}</span></div>
      <div className="weather-temp tabular">{item.temp}°</div><p>체감 {item.apparent}° · 풍속 {item.wind}km/h</p>
      <div className="weather-meta"><span>강수 {item.rain}%</span><span>PM10 {dustLabel(item.pm10)}</span></div>
      {item.rain >= 50 && <strong className="umbrella">☂ 우산 필요</strong>}
    </article>)}
    <p className="weather-source">{snapshot.asOf} 기준 · 출처 <a href={snapshot.source.url} target="_blank" rel="noreferrer">{snapshot.source.name}</a></p>
  </section>
}
