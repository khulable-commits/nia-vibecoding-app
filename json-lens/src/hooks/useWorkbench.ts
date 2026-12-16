import { useCallback, useEffect, useMemo, useState } from 'react'
import { parseJson, type ParseResult } from '../lib/json'
import { findPath } from '../lib/path'
import { changedLines, diffJson } from '../lib/diff'
import { presets } from '../lib/presets'
import { useWorkspace } from './useWorkspace'
import type { SampleTarget } from '../components/SampleDialog'
function calculate(a:ParseResult,b:ParseResult) {
  const invalid = !a.ok ? 'A · 원본' : !b.ok ? 'B · 비교 대상' : ''
  if (invalid) return {changes:[],error:`${invalid} 패널에 유효한 JSON을 입력해 주세요.`}
  return {changes:diffJson(a.value!, b.value!),error:''}
}
function scrollTo(id:string) {
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({
    block:'start', behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto':'smooth',
  }))
}
export function useWorkbench() {
  const {doc, update, status, restore} = useWorkspace()
  const a = useMemo(() => parseJson(doc.a), [doc.a])
  const b = useMemo(() => parseJson(doc.b), [doc.b])
  const [snapshot, setSnapshot] = useState(() => ({...calculate(a,b),a:doc.a,b:doc.b}))
  const matchingPreset = presets.find(v => v.a === doc.a && v.b === doc.b)
  const [query,setQuery] = useState(matchingPreset?.query ?? '$.users[0].name')
  const [submitted,setSubmitted] = useState(query)
  const [side,setSide] = useState<'A'|'B'>('A')
  const [dialog,setDialog] = useState<SampleTarget|null>(null)
  const [range,setRange] = useState<{start:number;end:number;key:number}>()
  const [notice,setNotice] = useState<{text:string;key:number}>()
  const notify = useCallback((text:string) => setNotice({text,key:Date.now()}),[])
  const result = useMemo(() => findPath(submitted,a),[submitted,a])
  const stale = doc.a !== snapshot.a || doc.b !== snapshot.b
  const highlights = useMemo(() => stale ? {} : {
    A: changedLines(doc.a, a.ranges, snapshot.changes, 'A'),
    B: changedLines(doc.b, b.ranges, snapshot.changes, 'B'),
  }, [a, b, doc.a, doc.b, snapshot, stale])
  useEffect(() => {
    if (restore) {
      setSnapshot({...calculate(a,b),a:doc.a,b:doc.b})
      const restoredQuery = matchingPreset?.query ?? '$'
      setQuery(restoredQuery)
      setSubmitted(restoredQuery)
    }
  }, [restore])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(undefined),2600)
    return () => clearTimeout(timer)
  },[notice])
  const compare = useCallback(() => {
    const value = calculate(a,b)
    setSnapshot({...value,a:doc.a,b:doc.b})
    scrollTo('diff-results')
    if (!value.error) notify(value.changes.length ? `${value.changes.length}개의 차이를 찾았습니다.` : '두 JSON이 동일합니다.')
  },[a,b,doc.a,doc.b,notify])
  useEffect(() => {
    const run = (event:KeyboardEvent) => {
      if (!dialog && (event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault(); compare()
      }
    }
    document.addEventListener('keydown',run)
    return () => document.removeEventListener('keydown',run)
  },[compare,dialog])
  function loadSample(index:number,target:SampleTarget) {
    const preset = presets[index]
    const nextA = target === 'B' ? doc.a:preset.a
    const nextB = target === 'A' ? doc.b:preset.b
    update({a:nextA,b:nextB})
    setSnapshot({...calculate(parseJson(nextA),parseJson(nextB)),a:nextA,b:nextB})
    if (target !== 'B') { setQuery(preset.query); setSubmitted(preset.query) }
    setDialog(null); setRange(undefined)
    notify(`${preset.name} 샘플을 불러왔습니다.`)
  }
  function reveal(m:{start:number;end:number}) {
    setSide('A');setRange({...m,key:Date.now()});scrollTo('panel-A')
  }
  return {doc,update,status,a,b,snapshot,matchingPreset,query,setQuery,side,setSide,dialog,setDialog,range,
    notice,notify,result,submitted,compare,loadSample,reveal,
    search: () => {setSubmitted(query);scrollTo('path-results')},
    stale, highlights,
    empty:!doc.a.trim() && !doc.b.trim(),
    edit:(key:'a'|'b',value:string) => {update({[key]:value}); if(key==='a') setRange(undefined)},
  }
}
