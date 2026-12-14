import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { Planet } from './Planet'
interface Props {
  text: string
  onChange: (text: string) => void
  onCopy: () => void
  onHistory: () => void
}
export function PromptConsole({text,onChange,onCopy,onHistory}:Props) {
  const field = useRef<HTMLTextAreaElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const [stuck,setStuck] = useState(false)
  const [keyboard,setKeyboard] = useState(false)
  const [offset,setOffset] = useState(0)
  useEffect(() => {
    const activate = (e:KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(el.tagName) && !el.isContentEditable && !document.querySelector('[role="dialog"]')) {
        e.preventDefault(); field.current?.focus({preventScroll:true})
      }
    }
    const onScroll = () => setStuck((anchor.current?.getBoundingClientRect().bottom || 0) < 38)
    const onResize = () => {
      const visual = window.visualViewport
      const compact = window.matchMedia('(max-width: 639px)').matches
      const gap = visual ? Math.max(0,window.innerHeight-visual.height-visual.offsetTop) : 0
      setOffset(gap)
      setKeyboard(compact && gap > 100 && document.activeElement === field.current)
    }
    window.addEventListener('keydown',activate)
    window.addEventListener('scroll',onScroll,{passive:true})
    window.visualViewport?.addEventListener('resize',onResize)
    onScroll()
    if (window.matchMedia('(pointer:fine)').matches && window.scrollY === 0) field.current?.focus({preventScroll:true})
    return () => {
      window.removeEventListener('keydown',activate)
      window.removeEventListener('scroll',onScroll)
      window.visualViewport?.removeEventListener('resize',onResize)
    }
  },[])
  return <div className="console-slot" ref={anchor}>
    <section className={'prompt-console' + (stuck ? ' is-compact' : '') + (keyboard ? ' is-keyboard' : '')}
      aria-label="프롬프트 콘솔" style={keyboard ? {bottom:offset+6} : undefined}>
      <div className="console-contents">
        <div className="console-label"><Icon name="terminal" size={14}/> PROMPT CONSOLE</div>
        <h2>하나의 질문, 무한한 가능성<span>.</span></h2>
        <p className="console-sub">프롬프트를 작성하고, 함께할 AI를 선택하세요.</p>
        <div className="prompt-input">
          <Icon name="spark" size={19}/>
          <textarea ref={field} rows={1} maxLength={12000} value={text} aria-label="프롬프트 입력"
            onChange={e=>onChange(e.target.value)} placeholder="AI에게 전달할 프롬프트를 입력하세요…"
            onBlur={e=>{
              if (!e.currentTarget.closest('.prompt-console')?.contains(e.relatedTarget)) setKeyboard(false)
            }} onKeyDown={e=>{
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); field.current?.blur() }
            }}/>
          <button className="copy-action" onMouseDown={e=>e.preventDefault()} onClick={()=>{
            onCopy()
            if (keyboard && text.trim()) field.current?.blur()
          }}><Icon name="copy" size={15}/>복사</button>
        </div>
        <div className="console-hint">
          <span><kbd>/</kbd> 눌러서 입력</span><i/>AI 카드를 누르면 복사 후 열려요
          <button className="console-history" onClick={onHistory}><Icon name="history" size={12}/>최근 기록</button>
        </div>
      </div>
      <Planet/>
      <button className="compact-history" aria-label="최근 프롬프트 열기" onClick={onHistory}><Icon name="history"/></button>
    </section>
  </div>
}
