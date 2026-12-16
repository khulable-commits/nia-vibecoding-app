import { useEffect } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import { Icon, Logo } from './components/Icons'
import { PathBar, PathResults } from './components/PathExplorer'
import SampleDialog, { sampleIcons } from './components/SampleDialog'
import EditorPanel from './components/editor/EditorPanel'
import DiffResults from './components/diff/DiffResults'
import { useWorkbench } from './hooks/useWorkbench'
import { presets } from './lib/presets'
import './index.css'
import './workspace.css'
export default function App() {
  const w = useWorkbench()
  useEffect(() => { document.title = 'JsonLens — JSON 포매터 & Diff 비교기' },[])
  return <>
    <Header theme={w.doc.theme} onTheme={() => w.update({theme:w.doc.theme==='light'?'dark':'light'})}
      onCompare={w.compare}/>
    <main className="page-width main-content">
      <Hero/>
      <section aria-label="JSON 편집 작업 공간">
        <div className="preset-row">
          <span className="preset-label"><Icon name="grid" size={15}/>샘플 프리셋</span>
          <div className="presets" role="group" aria-label="두 패널에 샘플 불러오기">
            {presets.map((preset,i) => <button key={preset.id} className="preset-button"
              aria-pressed={w.matchingPreset?.id === preset.id} onClick={() => w.loadSample(i,'both')}>
              <Icon name={sampleIcons[i]} size={14}/>{preset.name}
            </button>)}
          </div>
          <span className={`save-state ${/실패|안 됨/.test(w.status)?'failed':''}`}
            title="원문과 테마를 이 앱의 작업 공간에 자동 저장합니다."><i/>{w.status}</span>
        </div>
        <PathBar query={w.query} onQuery={w.setQuery} onSearch={w.search}/>
        <div className="mobile-tabs" role="group" aria-label="편집 패널 선택">
          <button aria-pressed={w.side==='A'} onClick={() => w.setSide('A')}>A · 원본</button>
          <button aria-pressed={w.side==='B'} onClick={() => w.setSide('B')}>B · 비교 대상</button>
        </div>
        <div className="panels">{(['A','B'] as const).map(side => <div key={side} id={`panel-${side}`}
          className={`panel-wrap ${w.side === side ? 'mobile-active':''}`}>
          <EditorPanel side={side} text={side==='A'?w.doc.a:w.doc.b} parsed={side==='A'?w.a:w.b}
            onChange={value => w.edit(side==='A'?'a':'b',value)} onSample={() => w.setDialog(side)}
            focusedRange={side==='A'?w.range:undefined} onNotice={w.notify} lineHighlights={w.highlights[side]}/>
        </div>)}</div>
      </section>
      <div id="diff-results" className="diff-block">
        <DiffResults changes={w.snapshot.changes} stale={w.stale} error={w.snapshot.error} onCompare={w.compare}
          onSample={() => w.setDialog('both')} isEmpty={w.empty}/>
      </div>
      <PathResults result={w.result} query={w.submitted} onReveal={w.reveal}/>
      <footer className="page-footer"><span><Logo small/>JsonLens</span>
        <span><Icon name="keyboard" size={15}/><kbd>Ctrl / ⌘</kbd> + <kbd>Enter</kbd>로 비교하기</span>
      </footer>
    </main>
    {w.dialog && <SampleDialog target={w.dialog} onClose={() => w.setDialog(null)} onApply={w.loadSample}/>}
    {w.notice && <div className="toast" role="status" key={w.notice.key}><Icon name="check" size={16}/>{w.notice.text}</div>}
  </>
}
