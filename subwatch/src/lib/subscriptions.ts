export const CATEGORIES = ['영상', '음악', '클라우드', 'AI', '멤버십', '뉴스'] as const
export type Category = typeof CATEGORIES[number]
export type Cycle = '주간' | '월간' | '연간'
export interface Subscription {
  id: string
  name: string
  category: Category
  amount: number
  cycle: Cycle
  nextDate: string
  trialEnd: string
  memo: string
  cancelled: boolean
}

const DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')
export const todayISO = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
// UTC is used only as an index for calendar dates, never to determine local "today".
const epochDay = (date: string) => Date.parse(`${date}T00:00:00.000Z`) / DAY
const fromDay = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)
export const daysUntil = (date: string, today = todayISO()) => epochDay(date) - epochDay(today)
export const money = (amount: number) => `${Math.round(amount).toLocaleString('ko-KR')}원`
export const annual = (s: Subscription) => s.amount * (s.cycle === '월간' ? 12 : s.cycle === '주간' ? 52 : 1)
export const monthly = (s: Subscription) => annual(s) / 12
export const isTrial = (s: Subscription, today = todayISO()) => !!s.trialEnd && s.trialEnd >= today
const anchor = (s: Subscription) => s.trialEnd || s.nextDate

function occurrence(s: Subscription, index: number): string {
  const start = anchor(s)
  if (index === 0) return start
  if (s.cycle === '주간') return fromDay(epochDay(start) + 7 * index)
  const [year, month, day] = start.split('-').map(Number)
  const absolute = year * 12 + month - 1 + index * (s.cycle === '연간' ? 12 : 1)
  const y = Math.floor(absolute / 12)
  const m = absolute % 12 + 1
  const last = monthDays(y, m)
  return `${String(y).padStart(4, '0')}-${pad(m)}-${pad(Math.min(day, last))}`
}
function monthDays(year: number, month: number) {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
}
function nextIndex(s: Subscription, today: string) {
  const start = anchor(s)
  if (s.cancelled || start >= today) return 0
  if (s.cycle === '주간') return Math.ceil(daysUntil(today, start) / 7)
  const [y, m] = start.split('-').map(Number)
  const [ty, tm] = today.split('-').map(Number)
  const elapsed = s.cycle === '연간' ? ty - y : (ty - y) * 12 + tm - m
  return elapsed + Number(occurrence(s, elapsed) < today)
}
export const effectiveDate = (s: Subscription, today = todayISO()) => occurrence(s, nextIndex(s, today))
const ended = (s: Subscription, today: string) => s.cancelled && anchor(s) < today
const isPaid = (s: Subscription, today: string) => !isTrial(s, today) && !ended(s, today)

export function categoryTotals(items: Subscription[], today = todayISO()): Record<Category, number> {
  const totals = Object.fromEntries(CATEGORIES.map(c => [c, 0])) as Record<Category, number>
  for (const s of items) if (isPaid(s, today)) totals[s.category] += monthly(s)
  return totals
}
export function summarize(items: Subscription[], today = todayISO()) {
  const result = {monthly:0, annual:0, active:0, upcoming:0, chargeCount:0}
  const month = today.slice(0, 7)
  for (const s of items) {
    if (!s.cancelled) result.active++
    if (isPaid(s, today)) {
      result.monthly += monthly(s)
      result.annual += annual(s)
    }
    let index = nextIndex(s, today)
    let date = occurrence(s, index)
    while (date >= today && date.slice(0, 7) === month) {
      result.upcoming += s.amount
      result.chargeCount++
      if (s.cancelled) break
      date = occurrence(s, ++index)
    }
  }
  return result
}

export function createSamples(today = todayISO()): Subscription[] {
  const after = (days: number) => fromDay(epochDay(today) + days)
  const seed = (letter: string, name: string, category: Category, amount: number, cycle: Cycle, day: number): Subscription => ({
    id:`example-${letter}`, name:`${name} ${letter}`, category, amount, cycle, nextDate:after(day),
    trialEnd:'', cancelled:false, memo:'',
  })
  return [
    seed('A', '비디오 스트리밍', '영상', 17000, '월간', 2),
    seed('B', '음악 스트리밍', '음악', 8900, '월간', 5),
    seed('C', '클라우드 저장소', '클라우드', 36000, '연간', 7),
    seed('D', 'AI 어시스턴트', 'AI', 24000, '월간', 14),
    {...seed('E', '멤버십', '멤버십', 9000, '월간', 12), cancelled:true},
    seed('F', '주간 뉴스', '뉴스', 1500, '주간', 8),
    {...seed('G', '온라인 클래스', '영상', 12900, '월간', 10), trialEnd:after(10)},
  ]
}

export function validDate(date: unknown) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const [year, month, day] = date.split('-').map(Number)
  return year > 0 && month >= 1 && month <= 12 && day > 0 && day <= monthDays(year, month)
}
export function validItems(value: unknown): value is Subscription[] {
  return Array.isArray(value) && new Set(value.map(s => s?.id)).size === value.length && value.every(s =>
    s && typeof s.id === 'string' && typeof s.name === 'string' && !!s.name.trim() && CATEGORIES.includes(s.category) &&
    Number.isSafeInteger(s.amount) && s.amount > 0 && ['연간', '월간', '주간'].includes(s.cycle) &&
    validDate(s.nextDate) && (s.trialEnd === '' || validDate(s.trialEnd)) &&
    typeof s.memo === 'string' && typeof s.cancelled === 'boolean')
}
