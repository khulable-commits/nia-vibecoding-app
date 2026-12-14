import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import { Emotion, Entry } from './journal'
export function useJournal() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [revision, setRevision] = useState(0)
  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const r = await api('entries')
      if (!r.ok) throw new Error()
      const result = await r.json()
      if (!Array.isArray(result.entries)) throw new Error()
      setEntries(result.entries)
    } catch { setLoadError(true) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  async function save(date: string, text: string, emotion: Emotion) {
    const res = await api(`entries/${date}`, {
      method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text, emotion}),
    })
    if (!res.ok) throw new Error('기록을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
    const entry: Entry = await res.json()
    setEntries(old => [entry, ...old.filter(x => x.date !== date)].sort((a, b) => b.date.localeCompare(a.date)))
    setRevision(n => n + 1)
    return entry
  }
  async function remove(date: string) {
    const res = await api(`entries/${date}`, {method: 'DELETE'})
    if (!res.ok) throw new Error('기록을 삭제하지 못했어요. 다시 시도해 주세요.')
    setEntries(old => old.filter(x => x.date !== date))
    setRevision(n => n + 1)
  }
  return {entries, loading, loadError, load, save, remove, revision}
}
