import { useEffect, useRef, useState } from 'react'
import { readLocal, useWorkspace, writeLocal } from './workspace'
import type { Card, CardInput, Settings } from '../types'
import type { PanelState } from '../components/panels/Panel'
import { writeClipboard } from './clipboard'
export function useHub() {
  const store = useWorkspace()
  const [text,setText] = useState(()=>readLocal('orbit.draft') || '')
  const [panel,setPanel] = useState<PanelState | null>(null)
  const [toast,setToast] = useState('')
  const blockedCard = useRef<Card | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const notify = (message: string) => {
    clearTimeout(timer.current)
    setToast(message)
    timer.current = setTimeout(()=>setToast(''),3600)
  }
  useEffect(()=>{ writeLocal('orbit.draft',text) },[text])
  useEffect(()=>()=>clearTimeout(timer.current),[])
  async function reportCopy(value:string,result:Promise<boolean>) {
    const success = await result
    if (success) notify('클립보드에 복사됨')
    else setPanel({kind:'manual',text:value})
    return success
  }
  const saveError = () => notify('기록을 저장하지 못했어요. 연결을 확인해 주세요.')
  async function copyPrompt() {
    if (!text.trim()) {
      setPanel(null)
      notify('먼저 프롬프트를 입력해 주세요.')
      document.querySelector<HTMLTextAreaElement>('[aria-label="프롬프트 입력"]')?.focus()
      return
    }
    setPanel(null)
    if (await reportCopy(text,writeClipboard(text))) {
      await store.mutate('prompts','POST',{text:text.trim()}).catch(() => {
        notify('클립보드에 복사됨 · 최근 기록은 저장하지 못했어요.')
      })
    }
  }
  function launch(card:Card,mode:'app'|'web'='web') {
    const url = mode === 'app' ? card.deeplink : card.url
    if (!url) {
      setPanel({kind:'edit',card})
      notify('이 AI의 웹 주소를 먼저 설정해 주세요.')
      return
    }
    setPanel(null)
    // Request copying while this tab still has focus, then open without awaiting permissions.
    const result = text.trim() ? writeClipboard(text) : Promise.resolve(false)
    let tab: Window | null = null
    try { tab = window.open('about:blank','_blank') } catch { /* Sandboxed browsers can refuse new windows. */ }
    if (!tab) {
      blockedCard.current = card
      setPanel({kind:'blocked',url})
      return
    }
    tab.opener = null
    completeLaunch(card,result)
    tab.location.href = url
  }
  function completeLaunch(card:Card,result:Promise<boolean>) {
    if (text.trim()) void reportCopy(text,result)
    if (!text.trim()) notify(`${card.name} 열기를 요청했어요.`)
    void store.mutate(`cards/${encodeURIComponent(card.id)}/launch`,'POST',{prompt:text.trim()}).catch(saveError)
  }
  function continueBlocked() {
    const card = blockedCard.current
    blockedCard.current = null
    setPanel(null)
    if (card) completeLaunch(card,text.trim() ? writeClipboard(text) : Promise.resolve(false))
  }
  function manualDone() {
    setPanel(null)
    if (text.trim()) void store.mutate('prompts','POST',{text:text.trim()}).catch(saveError)
  }
  const recall = (value:string) => {
    setText(value)
    setPanel(null)
    notify('프롬프트를 불러왔어요.')
    window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
    setTimeout(()=>document.querySelector<HTMLTextAreaElement>('[aria-label="프롬프트 입력"]')?.focus({preventScroll:true}),60)
  }
  async function saveCard(card:CardInput,id?:string) {
    await store.mutate(id ? `cards/${id}` : 'cards',id ? 'PUT' : 'POST',card)
    setPanel(null)
    notify(id ? 'AI 정보를 수정했어요.' : '새 AI를 라이브러리에 추가했어요.')
  }
  async function remove(id:string) {
    await store.mutate(`cards/${id}`,'DELETE')
    setPanel(null)
    notify('AI 카드를 삭제했어요.')
  }
  async function favorite(card:Card) {
    await store.mutate(`cards/${card.id}/favorite`,'PATCH',{favorite:!card.favorite})
    setPanel(null)
    notify(card.favorite ? '즐겨찾기 고정을 해제했어요.' : '즐겨찾기에 고정했어요.')
  }
  const settings = (next:Settings) => {
    void store.mutate('settings','PUT',next).catch(saveError)
  }
  return {
    ...store,text,setText,panel,setPanel,toast,notify,copyPrompt,launch,recall,
    saveCard,remove,favorite,settings,continueBlocked,manualDone,
  }
}
