import { useEffect } from 'react'
import { useHub } from './lib/useHub'
import { PromptConsole } from './components/PromptConsole'
import { Library } from './components/Library'
import { Activity } from './components/Activity'
import { Icon } from './components/Icon'
import { OrbitMark } from './components/Logos'
import Panel from './components/panels/Panel'
import './index.css'
import './components/console.css'
import './components/cards.css'
import './components/activity.css'
import './responsive.css'
export default function App() {
  const hub = useHub()
  const { cards,settings,prompts } = hub.data
  useEffect(()=>{ document.title = 'Orbit — AI 워크스페이스' },[])
  return <div className="app-shell">
    <a href="#main-content" className="skip-link">본문으로 건너뛰기</a>
    <header className="topbar"><div className="page-width header-inner">
      <div className="brand"><OrbitMark/><span>Orbit</span><span className="brand-badge">AI HUB</span></div>
      <span className="header-divider"/><span className="space-name">Personal workspace</span>
      <div className="header-right">
        <span className={'online-indicator' + (hub.error ? ' offline' : '')}><i/>
          {hub.error ? '오프라인' : hub.loading ? '연결 중' : '시스템 온라인'}</span>
        <span className="header-divider"/>
        <button className="icon-button help-button" aria-label="사용 방법" onClick={()=>hub.setPanel({kind:'help'})}><Icon name="help" size={19}/></button>
        <span className="user-avatar" aria-label="나의 개인 공간">ME</span>
      </div>
    </div></header>
    <main className="page-width main-content" id="main-content">
      <section className="page-intro">
        <div><div className="overline"><span className="glint">✦</span> PERSONAL WORKSPACE</div>
          <h1>AI 워크스페이스<span className="heading-period">.</span></h1>
          <p>나의 AI 도구를 한 곳에 모으고, 하나의 프롬프트로 연결하세요.</p>
        </div>
        <button className="primary-button" onClick={()=>hub.setPanel({kind:'add'})}><Icon name="plus" size={17}/>AI 추가</button>
      </section>
      {hub.error && <div className="connection-banner" role="status">저장소 연결을 확인해 주세요.
        <button onClick={hub.refresh}>다시 연결</button></div>}
      <PromptConsole text={hub.text} onChange={hub.setText} onCopy={hub.copyPrompt} onHistory={()=>hub.setPanel({kind:'history'})}/>
      <div className="main-columns">
        <Library cards={cards} settings={settings} onSettings={hub.settings} onLaunch={hub.launch}
          onMenu={card=>hub.setPanel({kind:'menu',card})} onAdd={()=>hub.setPanel({kind:'add'})} loading={hub.loading}/>
        <Activity cards={cards} prompts={prompts} onLaunch={hub.launch} onRecall={hub.recall} onHistory={()=>hub.setPanel({kind:'history'})}/>
      </div>
      <footer className="page-footer"><span><OrbitMark/> Orbit <em>AI HUB</em></span><small>나만의 AI 워크스페이스</small><span className="footer-id">WORKSPACE / 01</span></footer>
    </main>
    {hub.panel && <Panel panel={hub.panel} onClose={()=>hub.setPanel(null)} onPanel={hub.setPanel}
      onSave={hub.saveCard} onDelete={hub.remove} onFavorite={hub.favorite} onLaunch={hub.launch}
      onCopy={hub.copyPrompt} onRecall={hub.recall} prompts={prompts} hasPrompt={!!hub.text.trim()}
      onContinue={hub.continueBlocked} onManualDone={hub.manualDone}/>}
    <div className={'toast' + (hub.toast ? ' visible' : '')} role="status">{hub.toast && <><Icon name="check" size={16}/>{hub.toast}</>}</div>
  </div>
}
