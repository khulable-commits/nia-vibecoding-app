import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Card, CardInput, PromptRecord } from '../../types'
import { Icon, type IconName } from '../Icon'
import { ServiceLogo } from '../Logos'
import CardForm from './CardForm'
import './panel.css'
export type PanelState = {kind:'add'|'history'|'help'} | {kind:'menu'|'edit'|'delete';card:Card}
  | {kind:'manual';text:string} | {kind:'blocked';url:string}
interface Props {
  panel: PanelState
  onClose: ()=>void
  onPanel: (panel:PanelState)=>void
  onSave: (card:CardInput,id?:string)=>Promise<void>
  onDelete: (id:string)=>Promise<void>
  onFavorite: (card:Card)=>Promise<void>
  onLaunch: (card:Card,mode:'web'|'app')=>void
  onCopy: ()=>void
  onRecall: (text:string)=>void
  prompts: PromptRecord[]
  hasPrompt: boolean
  onContinue: ()=>void
  onManualDone: ()=>void
}
const titles = {add:'새 AI 추가',edit:'AI 정보 수정',delete:'AI 카드를 삭제할까요?',history:'최근 프롬프트',
  menu:'카드 메뉴',manual:'프롬프트 직접 복사',blocked:'새 탭으로 열기',help:'워크스페이스 사용법'}
function MenuItem({icon,children,onClick,disabled,danger}:{icon:IconName;children:React.ReactNode;
  onClick:()=>void;disabled?:boolean;danger?:boolean}) {
  return <button className={'panel-menu-item' + (danger ? ' danger' : '')} disabled={disabled} onClick={onClick}>
    <Icon name={icon} size={17}/>{children}</button>
}
export default function Panel(props:Props) {
  const {panel,onClose,onPanel,onLaunch,onCopy,onRecall,hasPrompt,prompts} = props
  const card = 'card' in panel ? panel.card : null
  const host = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const busyRef = useRef(false)
  useEffect(()=>{
    const previous = document.activeElement as HTMLElement
    const background = document.getElementById('root')
    if (background) background.inert = true
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) closeRef.current()
      if (e.key !== 'Tab') return
      const items = Array.from(host.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input, select, textarea, a[href], [tabindex="0"]') || [])
      const first = items[0], last = items[items.length-1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown',handle)
    return ()=>{
      document.body.style.overflow = overflow
      if (background) background.inert = false
      document.removeEventListener('keydown',handle)
      previous?.focus({preventScroll:true})
    }
  },[])
  useEffect(()=>{
    setError('')
    const selector = panel.kind === 'manual' ? 'textarea' : '.panel-close'
    const focused = host.current?.querySelector<HTMLElement>(selector)
    focused?.focus({preventScroll:true})
    if (focused instanceof HTMLTextAreaElement) focused.select()
  },[panel.kind])
  async function run(action:()=>Promise<void>) {
    if (busyRef.current) return
    setBusy(true); busyRef.current = true; setError('')
    try { await action() } catch(e) { setError(e instanceof Error ? e.message : '저장하지 못했어요. 다시 시도해 주세요.') }
    finally { setBusy(false); busyRef.current = false }
  }
  return createPortal(<div className="panel-backdrop" onMouseDown={e=>{
    if (e.target === e.currentTarget && !busyRef.current) onClose()
  }}><div className="panel-dialog" role="dialog" aria-modal="true" aria-labelledby="panel-heading" ref={host}>
    <div className="panel-handle"/>
    <header className="panel-head"><div><div className="panel-eyebrow">ORBIT / WORKSPACE</div>
      <h2 id="panel-heading">{panel.kind === 'menu' && card ? card.name : titles[panel.kind]}</h2></div>
      <button className="panel-close" aria-label="닫기" onClick={onClose} disabled={busy}>×</button></header>
    {(panel.kind === 'add' || panel.kind === 'edit') && <CardForm key={card?.id || 'add'} card={card}
      onSave={input=>run(()=>props.onSave(input,card?.id))} busy={busy} onClose={onClose}/>}
    {panel.kind === 'menu' && card && <><div className="menu-service"><ServiceLogo name={card.name} logo={card.logo} size={38}/>
      <div><strong>{card.category}</strong><small>{card.uses}회 사용 · {card.last_used ? '최근 ' + new Date(card.last_used).toLocaleString('ko-KR') : '아직 사용 기록이 없어요'}</small></div></div>
      <div className="panel-menu">
        <MenuItem icon="copy" onClick={onCopy} disabled={!hasPrompt}>프롬프트 복사</MenuItem>
        <MenuItem icon="external" onClick={()=>onLaunch(card,'app')} disabled={!card.deeplink}>앱으로 열기{!card.deeplink && <small>앱 링크 미등록</small>}</MenuItem>
        <MenuItem icon="external" onClick={()=>onLaunch(card,'web')}>웹으로 열기{!card.url && <small>주소 설정</small>}</MenuItem>
        <div className="menu-rule"/>
        <MenuItem icon="pin" onClick={()=>void run(()=>props.onFavorite(card))} disabled={busy}>
          {card.favorite ? '즐겨찾기 고정 해제' : '즐겨찾기 고정'}</MenuItem>
        <MenuItem icon="pen" onClick={()=>onPanel({kind:'edit',card})}>수정</MenuItem>
        <MenuItem icon="folder" danger onClick={()=>onPanel({kind:'delete',card})}>삭제</MenuItem>
      </div></>}
    {panel.kind === 'delete' && card && <><p className="panel-note"><b>{card.name}</b> 카드와 이 AI의 사용 기록이 삭제돼요. 이 작업은 되돌릴 수 없어요.</p>
      <div className="panel-actions"><button onClick={onClose} disabled={busy}>취소</button>
        <button className="danger-solid" disabled={busy} onClick={()=>void run(()=>props.onDelete(card.id))}>{busy ? '삭제하는 중…' : '삭제하기'}</button></div></>}
    {panel.kind === 'history' && <><p className="panel-note">최근에 사용한 질문을 눌러 입력창에 다시 불러오세요.</p>
      {prompts.length ? <div className="history-choices">{prompts.map(p=><button key={p.text} onClick={()=>onRecall(p.text)}>
        <span>{p.text}</span><small>{new Date(p.used_at).toLocaleString('ko-KR')}</small></button>)}</div>
      : <div className="panel-empty"><Icon name="history" size={27}/><strong>아직 저장된 프롬프트가 없어요</strong>
        <p>프롬프트를 복사하거나 AI를 열면<br/>최근 질문 5개가 자동으로 저장돼요.</p></div>}</>}
    {panel.kind === 'manual' && <><p className="panel-note">자동 복사를 사용할 수 없어요. 아래 텍스트를 선택해 복사한 후 AI에 붙여넣으세요.</p>
      <textarea className="manual-copy" aria-label="직접 복사할 프롬프트" readOnly value={panel.text} onFocus={e=>e.currentTarget.select()}/>
      <div className="panel-actions"><button className="accent-solid" onClick={props.onManualDone}>복사를 마쳤어요</button></div></>}
    {panel.kind === 'blocked' && <><p className="panel-note">브라우저에서 새 탭 열기가 차단됐어요. 아래 링크를 직접 눌러 서비스를 여세요.</p>
      <a className="direct-link" href={panel.url} target="_blank" rel="noopener noreferrer" onClick={props.onContinue}>서비스 열기 <Icon name="external" size={16}/></a></>}
    {panel.kind === 'help' && <div className="help-steps">
      <p><b>01 · 프롬프트 작성</b>콘솔에 질문을 입력하세요. 컴퓨터에서는 / 키로 입력창에 바로 이동해요.</p>
      <p><b>02 · AI 선택</b>카드를 누르면 질문이 복사되고 AI가 새 탭으로 열려요. 열린 서비스에 직접 붙여넣으세요.</p>
      <p><b>03 · 내 공간 관리</b>카드의 ⋯ 메뉴에서 즐겨찾기, 주소 수정, 앱 연결을 설정하세요. 피클과 뮤즈는 사용할 웹 주소를 먼저 등록해 주세요.</p>
      <p className="help-storage">로그인 없이 이 브라우저의 익명 공간에 카드와 사용 기록을 저장해요. 브라우저 데이터를 지우면 기존 공간에 연결되지 않아요.</p>
    </div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div></div>,document.body)
}
