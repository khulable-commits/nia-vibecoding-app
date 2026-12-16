import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { presets } from '../lib/presets'

type Doc = {a: string; b: string; theme: 'light' | 'dark'}
function isDoc(value: unknown): value is Doc {
  if (!value || typeof value !== 'object') return false
  const doc = value as Partial<Doc>
  return typeof doc.a === 'string' && typeof doc.b === 'string' && ['light', 'dark'].includes(doc.theme ?? '')
}
// Only an opaque workspace handle is stored on the device, never JSON contents.
function getWorkspaceId() {
  try {
    const stored = localStorage.getItem('jsonlens.workspace-id')
    if (stored && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(stored)) return stored
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    bytes[6] = (bytes[6] & 15) | 64
    bytes[8] = (bytes[8] & 63) | 128
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
    const id = hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20)
    localStorage.setItem('jsonlens.workspace-id', id)
    return id
  } catch { return '' }
}
const defaultDoc:Doc = {a:presets[0].a,b:presets[0].b,theme:'light'}
export function useWorkspace() {
  const [doc, setDoc] = useState<Doc>(defaultDoc)
  const [id] = useState(getWorkspaceId)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('불러오는 중…')
  const [restore, setRestore] = useState(0)
  const touched = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const lastSaved = useRef('')
  useEffect(() => {
    const ctrl = new AbortController()
    const load = async () => {
      try {
        if (!id) throw new Error()
        const response = await api(`workspace/${id}`, { signal: ctrl.signal })
        if (!response.ok) throw new Error()
        const saved = await response.json()
        if (ctrl.signal.aborted) return
        if (!touched.current && isDoc(saved)) {
          setDoc(saved)
          lastSaved.current = JSON.stringify(saved)
          setRestore(n => n + 1)
        }
        setReady(true)
        setStatus('자동 저장됨')
      } catch {
        if (!ctrl.signal.aborted) setStatus('저장 연결 안 됨')
      }
    }
    load()
    return () => ctrl.abort()
  }, [id])
  useEffect(() => {
    document.documentElement.dataset.theme = doc.theme
    document.documentElement.style.colorScheme = doc.theme
  }, [doc.theme])
  useEffect(() => {
    if (!ready) return
    const payload = JSON.stringify(doc)
    if (payload === lastSaved.current) return
    let current = true
    setStatus('저장 중…')
    const save = () => {
      queue.current = queue.current.then(async () => {
        if (!current) return
        try {
          const response = await api(`workspace/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: payload,
          })
          if (!response.ok) throw new Error()
          lastSaved.current = payload
          if (current) setStatus('자동 저장됨')
        } catch { if (current) setStatus('자동 저장 실패') }
      })
    }
    const timer = window.setTimeout(save, 220)
    // Preserve a last-keystroke edit when the user immediately refreshes the page.
    const flush = () => {
      if (lastSaved.current !== payload) {
        void api(`workspace/${id}`, {method:'PUT',headers:{'Content-Type':'application/json'},body:payload,
          keepalive: new Blob([payload]).size < 60000}).catch(() => undefined)
      }
    }
    window.addEventListener('pagehide',flush)
    return () => { current = false; clearTimeout(timer);window.removeEventListener('pagehide',flush) }
  }, [doc, ready, id])
  function update(patch: Partial<Doc>) { touched.current = true; setDoc(old => ({...old, ...patch})) }
  return {doc, update, status, restore}
}
