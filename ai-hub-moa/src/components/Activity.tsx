import type { Card, PromptRecord } from '../types'
import { Icon } from './Icon'
import { ServiceLogo } from './Logos'
interface Props {
  cards: Card[]
  prompts: PromptRecord[]
  onLaunch: (card:Card)=>void
  onRecall: (text:string)=>void
  onHistory: ()=>void
}
export function Activity({cards,prompts,onLaunch,onRecall,onHistory}:Props) {
  const top = [...cards].sort((a,b)=>b.uses-a.uses || (b.last_used || '').localeCompare(a.last_used || '')).slice(0,3)
  return <aside className="activity-rail" aria-label="워크스페이스 활동">
    <section className="rail-panel ranking">
      <div className="rail-eyebrow"><span className="lilac-line"/> USAGE RANKING</div>
      <div className="rail-heading"><h2><Icon name="trend" size={19}/>자주 쓰는 AI</h2><span className="top-label">TOP 3</span></div>
      <div className="rank-list">
        {top.map((card,index)=><button className="rank-row" key={card.id} onClick={()=>onLaunch(card)}>
          <span className={'rank-number rank-'+index}>{String(index+1).padStart(2,'0')}</span>
          <ServiceLogo logo={card.logo} name={card.name} size={31}/>
          <strong>{card.name}</strong><span className="rank-count">{card.uses}<small>회</small></span>
        </button>)}
        {!top.length && <p className="rail-description">AI를 등록하면 순위가 표시돼요.</p>}
      </div>
      <div className="rank-foot"><span className="status-dot"/>
        {top.some(card=>card.uses > 0) ? '누적 사용 횟수 기준' : '첫 사용 후 순위가 업데이트돼요'}
      </div>
    </section>
    <section className="rail-panel recent-panel">
      <div className="rail-eyebrow"><span className="lilac-line"/> RECENT HISTORY</div>
      <div className="rail-heading"><h2><Icon name="history" size={18}/>최근 프롬프트</h2>
        <button className="rail-next" aria-label="최근 프롬프트 전체 보기" onClick={onHistory}><Icon name="arrow" size={16}/></button></div>
      {prompts.length ? <div className="recent-items">{prompts.slice(0,3).map(p=>
        <button key={p.text} onClick={()=>onRecall(p.text)}><Icon name="chat" size={13}/><span>{p.text}</span><Icon name="external" size={12}/></button>
      )}</div> : <div className="empty-history"><span className="empty-history-icon"><Icon name="chat" size={20}/></span>
        <p>아직 프롬프트 기록이 없어요</p><small>사용한 프롬프트가 여기에 쌓여요.</small></div>}
      <div className="history-foot"><Icon name="layers" size={13}/> 최근 5개까지 자동 저장</div>
    </section>
    <div className="tip-box"><div className="tip-label"><Icon name="bulb" size={13}/> WORKSPACE TIP</div>
      <p>자주 쓰는 AI는 <b>즐겨찾기에 고정</b>해<br className="wide-only"/> 가장 먼저 만나보세요.</p>
      <svg className="tip-decoration" aria-hidden="true" viewBox="0 0 58 58" fill="none"><g stroke="currentColor" strokeWidth="1"><path d="m29 2 5 18 18-7-13 15 17 8-21-1-2 21-7-18L9 47l11-17L2 25l21-3z"/><path d="m29 2-1 26 24-15M28 28l28 8M28 28l5 28M28 28 9 47M28 28 2 25"/></g></svg>
    </div>
  </aside>
}
