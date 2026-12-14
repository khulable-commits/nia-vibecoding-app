import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { Workspace } from '../types'
import { initialWorkspace, isWorkspace } from './workspaceData'
const CACHE = 'orbit.workspace.v1'
export function readLocal(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
export function writeLocal(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Private browsing: continue in memory. */ }
}
function identity() {
  const saved = readLocal('orbit.identity')
  if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved
  const id = globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16)
    return (c === 'x' ? r : (r & 3) | 8).toString(16)
  })
  writeLocal('orbit.identity', id)
  return id
}
const owner = identity()
function readCache(): Workspace {
  try {
    const value = JSON.parse(readLocal(CACHE + owner) || 'null')
    if (isWorkspace(value)) return value
  } catch { /* A stale cache should never stop server recovery. */ }
  return initialWorkspace()
}
async function request(path: string, method = 'GET', body?: unknown) {
  const res = await api(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Workspace-Id': owner },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    let message = '저장하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.'
    try { const data = await res.json(); if (typeof data.detail === 'string') message = data.detail } catch { /* fallback */ }
    throw new Error(message)
  }
  return res.json()
}
export function useWorkspace() {
  const [data, setData] = useState<Workspace>(readCache)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const version = useRef(0)
  const refresh = useCallback(async () => {
    const ticket = ++version.current
    try {
      const next: unknown = await request('workspace')
      if (ticket !== version.current) return
      if (!isWorkspace(next)) throw new Error('저장된 카드 정보를 불러올 수 없어요.')
      setData(next)
      writeLocal(CACHE + owner, JSON.stringify(next))
      setError(false)
    } catch {
      if (ticket === version.current) setError(true)
    } finally { if (ticket === version.current) setLoading(false) }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  const mutate = useCallback(async (path: string, method: string, body?: unknown) => {
    await request(path, method, body)
    await refresh()
  }, [refresh])
  return { data, loading, error, refresh, mutate }
}
