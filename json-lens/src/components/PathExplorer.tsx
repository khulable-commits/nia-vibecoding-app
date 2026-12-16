import { useState } from 'react'
import { Icon } from './Icons'
import type { findPath } from '../lib/path'

type Match = ReturnType<typeof findPath>['matches'][number]
type PathBarProps = {query: string; onQuery: (query: string) => void; onSearch: () => void}
export function PathBar({query, onQuery, onSearch}: PathBarProps) {
  return <form className="path-bar" onSubmit={e => {e.preventDefault(); onSearch()}}>
    <label htmlFor="path-query"><Icon name="path" size={18}/><strong>JSON Path</strong></label>
    <input id="path-query" value={query} onChange={e => onQuery(e.target.value)} dir="ltr"
      spellCheck={false} autoComplete="off" placeholder="$.users[0].name" aria-label="JSON Path 경로"/>
    <button className="path-submit" type="submit">탐색 <Icon name="return" size={13}/></button>
    <span className="path-hint"><span>A</span> 원본 JSON에서 경로를 탐색합니다</span>
  </form>
}
export function PathResults({result,query,onReveal}:{result:ReturnType<typeof findPath>;query:string;onReveal:(m:Match)=>void}) {
  const [limit, setLimit] = useState(50)
  return <section className="path-results" id="path-results" aria-labelledby="path-title">
    <div className="section-heading"><span className="section-icon"><Icon name="path" size={20}/></span>
      <h2 id="path-title">JSON Path 탐색 결과</h2>
      <span className="match-count">{result.matches.length}개 일치</span>
    </div>
    <div className="result-card">
      {result.matches.length > 0 ? <>
        <div className="table-scroll"><table className="path-table">
          <thead><tr><th>경로</th><th>값</th><th>타입</th><th><span className="sr-only">원문 이동</span></th></tr></thead>
          <tbody>{result.matches.slice(0, limit).map(m => <tr key={m.path} onClick={() => onReveal(m)}>
            <td><button onClick={e => {e.stopPropagation();onReveal(m)}} aria-label={`${m.path} 원문으로 이동`}>{m.path}</button></td>
            <td><code>{JSON.stringify(m.value)}</code></td><td><span className="type-tag">{m.type}</span></td>
            <td><Icon name="arrow" size={14}/></td></tr>)}</tbody>
        </table></div>
        {result.matches.length > limit && <button className="more-results" onClick={() => setLimit(n=>n+50)}>50개 더 보기</button>}
        <p className="table-note"><Icon name="return" size={13}/> 결과를 선택하면 원본의 해당 위치로 이동합니다.</p>
      </> : <div className="path-empty"><Icon name="path" size={22}/><strong>{result.message || '일치하는 경로가 없습니다.'}</strong>
        {query && <code>{query}</code>}</div>}
    </div>
  </section>
}
