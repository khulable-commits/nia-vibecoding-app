export const EMOTIONS = ['기쁨', '평온', '지침', '불안', '짜증', '뿌듯함'] as const
export type Emotion = typeof EMOTIONS[number]
export interface Entry {
  date: string
  text: string
  emotion: Emotion
  comment: string
  summary: string
  created_at: string
  updated_at: string
}
export function localDate(value = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}
export const asDate = (s: string) => new Date(`${s}T12:00:00`)
export const dateLabel = (s: string) => asDate(s).toLocaleDateString('ko-KR', {
  month: 'long', day: 'numeric', weekday: 'long',
})
export const moodIndex = (e: Emotion) => EMOTIONS.indexOf(e)
export function recommendation(entries: Entry[], day: string) {
  const recent = entries.filter(x => x.date <= day).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14)
  if (!recent.length) return null
  const counts = new Map<Emotion, number>()
  recent.forEach(e => counts.set(e.emotion, (counts.get(e.emotion) || 0) + 1))
  const [emotion, count] = [...counts].sort((a, b) => b[1] - a[1])[0]
  return {emotion, count, total: recent.length}
}
