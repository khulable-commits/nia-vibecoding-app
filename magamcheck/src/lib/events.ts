export type EventStatus = '응모함' | '당첨' | '미당첨'
export interface EventItem {
  id: number
  title: string
  organizer: string
  prize: string
  deadline: string
  announcement: string
  status: EventStatus
  artwork: string
}
export type EventDraft = Omit<EventItem, 'id' | 'artwork'>
export function kstToday(now = new Date()): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}
export function daysLeft(iso: string, today: string): number {
  return (Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000
}
export function dateLabel(iso: string): string {
  return iso.replace(/-/g, '.')
}
export function longDate(iso: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
  }).format(new Date(`${iso}T00:00:00Z`))
}
