import { useEffect, useRef, useState } from 'react'
import type { Card, Settings } from '../types'
import { categories } from '../types'
import { Icon, categoryIcon } from './Icon'
import { ServiceLogo } from './Logos'
interface Props {
  cards: Card[]
  settings: Settings
  onSettings: (settings:Settings)=>void
  onLaunch: (card:Card)=>void
  onMenu: (card:Card)=>void
  onAdd: ()=>void
  loading: boolean
}
function ServiceCard({card,onMenu,onLaunch}: {card:Card;onMenu:Props['onMenu'];onLaunch:Props['onLaunch']}) {
  return <article className={'service-card tint-' + card.logo}>
    <button className="card-launch" onClick={()=>onLaunch(card)} aria-label={`${card.name} ${card.url ? '열기' : '주소 설정'}`}>
      <div className="card-identity"><ServiceLogo logo={card.logo} name={card.name}/>
        {card.favorite && <span className="pinned" title="즐겨찾기 고정"><Icon name="pin" size={14}/></span>}
      </div>
      <h3><span>{card.name}</span><Icon name="external" size={15}/></h3>
      <p>{card.description}</p>
      <div className="card-metadata">
        <span className={'category-tag tag-' + card.category}><Icon name={categoryIcon[card.category] || 'layers'} size={12}/>{card.category}</span>
        <span className="use-count"><Icon name="chart" size={12}/>{card.uses.toLocaleString()}회 사용</span>
      </div>
    </button>
    <button className="card-more" aria-label={`${card.name} 메뉴`} aria-haspopup="dialog" onClick={()=>onMenu(card)}><Icon name="more" size={19}/></button>
  </article>
}
export function Library({cards,settings,onSettings,onLaunch,onMenu,onAdd,loading}:Props) {
  const [limit,setLimit] = useState(12)
  const marker = useRef<HTMLDivElement>(null)
  const shown = cards.filter(c=>settings.category === '전체' || c.category === settings.category)
    .sort((a,b)=>Number(b.favorite)-Number(a.favorite) || (settings.sort === 'name'
      ? a.name.localeCompare(b.name,'ko') : (b.last_used || '').localeCompare(a.last_used || '')))
  useEffect(()=>{ setLimit(12) },[settings.category,settings.sort])
  useEffect(()=>{
    if (!marker.current || !('IntersectionObserver' in window)) return
    const obs = new IntersectionObserver(entries=>{
      if (entries[0].isIntersecting) setLimit(v=>v+12)
    },{rootMargin:'200px'})
    obs.observe(marker.current)
    return ()=>obs.disconnect()
  },[shown.length,limit])
  return <section className="library" aria-labelledby="library-title">
    <div className="section-header">
      <div className="section-heading"><span className="section-icon"><Icon name="grid" size={18}/></span>
        <h2 id="library-title">AI 라이브러리</h2><span className="count-badge">{cards.length}</span></div>
      <label className="sort-select"><Icon name="sort" size={14}/>
        <select aria-label="AI 정렬 방식" value={settings.sort} onChange={e=>onSettings({...settings,sort:e.target.value as Settings['sort']})}>
          <option value="recent">최근 사용순</option><option value="name">이름순</option>
        </select><Icon name="down" size={12}/></label>
    </div>
    <div className="category-filters" aria-label="카테고리 필터">
      {categories.map(cat=><button key={cat} aria-pressed={settings.category === cat}
        onClick={()=>onSettings({...settings,category:cat})} className={settings.category === cat ? 'active' : ''}>
          <Icon name={categoryIcon[cat]} size={14}/>{cat}</button>)}
    </div>
    {loading && !cards.length ? <div className="list-status">AI 라이브러리를 불러오는 중이에요…</div>
      : <div className="card-grid">
        {shown.slice(0,limit).map(card=><ServiceCard key={card.id} card={card} onMenu={onMenu} onLaunch={onLaunch}/>)}
        {!shown.length && <div className="list-status">이 카테고리에 등록된 AI가 없어요.</div>}
        {shown.length <= limit && <button className="add-tile" onClick={onAdd}>
          <span className="add-tile-icon"><Icon name="plus" size={22}/></span><strong>새 AI 추가</strong><small>나만의 AI를 연결하세요</small>
        </button>}
      </div>}
    {shown.length > limit && <div ref={marker}><button className="more-cards" onClick={()=>setLimit(v=>v+12)}>AI 더 보기</button></div>}
  </section>
}
