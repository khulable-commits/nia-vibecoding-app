import { useEffect, useRef, useState } from 'react'
import type { SetStateAction } from 'react'
import { api } from './api'
import { createSamples, validItems, type Subscription } from './subscriptions'
type Theme = 'light' | 'dark'
interface Snapshot {
  items: Subscription[]
  theme: Theme
  revision: number
}
const KEY = 'subwatch.workspace.v1'
const ID = 'subwatch.browser.v1'
const valid = (v: unknown): v is Snapshot => {
  if (v === null || typeof v !== 'object') return false
  const s = v as Partial<Snapshot>
  return validItems(s.items) && (s.theme === 'light' || s.theme === 'dark') && Number.isSafeInteger(s.revision)
}
function initial() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (valid(saved)) return saved
  } catch { /* Storage unavailable or old cache: restore the persisted workspace below. */ }
  return {items:createSamples(), theme:'light' as Theme, revision:0}
}
function workspaceId() {
  const makeId = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const n = crypto.getRandomValues(new Uint8Array(1))[0] % 16
    return (c === 'x' ? n : (n & 3) | 8).toString(16)
  })
  try {
    const saved = localStorage.getItem(ID)
    if (saved && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(saved)) return saved
    const key = makeId()
    localStorage.setItem(ID, key)
    return key
  } catch { return makeId() }
}
function cache(s: Snapshot) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false }
}
export function useWorkspace() {
  const [snapshot, setSnapshot] = useState<Snapshot>(initial)
  const [id] = useState(workspaceId)
  const current = useRef(snapshot)
  const [loading, setLoading] = useState(true)
  const [storageMessage, setMessage] = useState('')
  const [online, retry] = useState(0)
  useEffect(() => {
    let mounted = true
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    const sync = async () => {
      try {
        const res = await api(`workspaces/${id}`, {signal:controller.signal})
        if (!res.ok) throw new Error('read')
        const remote: unknown = await res.json()
        if (!mounted) return
        if (valid(remote) && remote.revision > current.current.revision) {
          current.current = remote
          setSnapshot(remote)
        }
      } catch {
        if (mounted) setMessage('연결을 기다리는 동안 이 브라우저에 변경 사항을 보관합니다.')
      } finally {
        clearTimeout(timeout)
        if (mounted) setLoading(false)
      }
    }
    const start = setTimeout(() => { void sync() }, 0)
    return () => {
      mounted = false
      clearTimeout(start)
      clearTimeout(timeout)
      controller.abort()
    }
  }, [id])
  useEffect(() => {
    if (loading) return
    let mounted = true
    const controller = new AbortController()
    const localSaved = cache(snapshot)
    const timer = setTimeout(async () => {
      try {
        const res = await api(`workspaces/${id}`, {
          method:'PUT', headers:{'Content-Type':'application/json'},
          body:JSON.stringify(snapshot), signal:controller.signal,
        })
        if (!res.ok) throw new Error('save')
        const stored: unknown = await res.json()
        if (!mounted) return
        if (valid(stored) && stored.revision > current.current.revision) {
          current.current = stored
          setSnapshot(stored)
        }
        setMessage(localSaved ? '' : '브라우저 저장 공간을 사용할 수 없어 서버에 저장했어요.')
      } catch {
        if (mounted) setMessage(localSaved ? '연결이 끊겨 이 브라우저에 저장했어요.' : '저장할 수 없습니다. 저장 공간과 연결을 확인해 주세요.')
      }
    }, 80)
    return () => { mounted = false; clearTimeout(timer); controller.abort() }
  }, [id, loading, snapshot, online])
  useEffect(() => {
    const handleOnline = () => retry(n => n + 1)
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return
      try {
        const s: unknown = JSON.parse(e.newValue)
        if (valid(s) && s.revision > current.current.revision) {
          current.current = s
          setSnapshot(s)
        }
      } catch { /* Ignore incomplete or incompatible updates from another tab. */ }
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])
  function commit(patch: Partial<Pick<Snapshot, 'items' | 'theme'>>) {
    const next = {...current.current, ...patch, revision:Math.max(Date.now(), current.current.revision + 1)}
    current.current = next
    cache(next)
    setSnapshot(next)
  }
  const setItems = (action: SetStateAction<Subscription[]>) => commit({
    items:typeof action === 'function' ? action(current.current.items) : action,
  })
  const setTheme = (action: SetStateAction<Theme>) => commit({
    theme:typeof action === 'function' ? action(current.current.theme) : action,
  })
  return {items:snapshot.items, theme:snapshot.theme, setItems, setTheme, loading, storageMessage}
}
