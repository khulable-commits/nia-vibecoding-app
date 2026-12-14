import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import type { EventItem, EventDraft, EventStatus } from './events'

async function request<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  let response: Response
  try {
    response = await api(path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      body: data ? JSON.stringify(data) : undefined,
    })
  } catch {
    throw new Error('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.')
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new Error(typeof problem?.detail === 'string' ? problem.detail : '요청을 처리하지 못했어요. 다시 시도해 주세요.')
  }
  if (method === 'DELETE') return undefined as T
  try {
    return await response.json() as T
  } catch {
    throw new Error('이벤트 정보를 읽지 못했어요. 다시 불러와 주세요.')
  }
}

export function useEvents() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const rows = await request<EventItem[]>('events')
      if (!Array.isArray(rows)) throw new Error('목록을 불러오지 못했어요. 다시 시도해 주세요.')
      setEvents(rows)
    } catch (err) {
      setError(err instanceof Error ? err.message : '목록을 불러오지 못했어요.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  async function save(draft: EventDraft, id?: number) {
    const row = await request<EventItem>(id ? `events/${id}` : 'events', id ? 'PUT' : 'POST', draft)
    setEvents(current => id ? current.map(item => item.id === id ? row : item) : [...current, row])
    setNotice(id ? '이벤트를 수정했어요.' : '새 이벤트를 등록했어요.')
  }

  async function remove(id: number) {
    await request(`events/${id}`, 'DELETE')
    setEvents(current => current.filter(item => item.id !== id))
    setNotice('이벤트를 삭제했어요.')
  }

  async function updateStatus(id: number, status: EventStatus) {
    const row = await request<EventItem>(`events/${id}/status`, 'PATCH', { status })
    setEvents(current => current.map(item => item.id === id ? row : item))
    setNotice('응모 상태를 변경했어요.')
  }

  return { events, loading, error, notice, load, save, remove, updateStatus }
}
