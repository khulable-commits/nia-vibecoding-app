import test from 'node:test'
import assert from 'node:assert/strict'
import {
  annual, monthly, daysUntil, effectiveDate, categoryTotals, summarize, createSamples, validItems,
} from '../src/lib/subscriptions.ts'

const date = '2026-12-16'
const samples = createSamples(date)
const weekly = {...samples[0], cycle:'주간', amount:1200, nextDate:'2026-12-02'}

test('샘플 월간·연간 금액과 카테고리의 합계가 일치한다', () => {
  const summary = summarize(samples, date)
  assert.equal(summary.monthly, 68400)
  assert.equal(summary.annual, 820800)
  assert.equal(summary.active, 6)
  assert.equal(summary.upcoming, 110800)
  assert.equal(summary.chargeCount, 8)
  assert.equal(Object.values(categoryTotals(samples, date)).reduce((a,b) => a+b, 0), summary.monthly)
  assert.equal(monthly(weekly), 5200)
  assert.equal(annual(weekly), 62400)
  assert.equal(monthly({...weekly, cycle:'연간', amount:10001}), 10001 / 12)
})

test('월말과 윤년의 기준 결제일을 유지한다', () => {
  const m = {...samples[0], nextDate:'2024-01-31'}
  assert.equal(effectiveDate(m, '2024-02-01'), '2024-02-29')
  assert.equal(effectiveDate(m, '2025-02-01'), '2025-02-28')
  assert.equal(effectiveDate(m, '2024-03-01'), '2024-03-31')
  assert.equal(effectiveDate(m, '2027-01-01'), '2027-01-31')
  const y = {...m, cycle:'연간', nextDate:'2024-02-29'}
  assert.equal(effectiveDate(y, '2025-02-01'), '2025-02-28')
  assert.equal(effectiveDate(y, '2028-01-01'), '2028-02-29')
})

test('오늘부터 월말까지 반복 청구하고 해지 예정은 한 번만 청구한다', () => {
  assert.equal(summarize([weekly], '2026-12-01').upcoming, 6000)
  assert.equal(summarize([weekly], date).upcoming, 3600)
  const last = {...weekly, nextDate:date, cancelled:true}
  assert.equal(summarize([last], date).upcoming, 1200)
  assert.equal(summarize([last], '2026-12-17').monthly, 0)
  assert.equal(summarize([last], '2026-12-17').upcoming, 0)
})

test('무료체험의 첫 청구액은 예정액에만 포함한다', () => {
  const s = {...samples[0], trialEnd:'2026-12-22'}
  assert.equal(effectiveDate(s, date), s.trialEnd)
  assert.deepEqual(summarize([s], date), {monthly:0, annual:0, active:1, upcoming:17000, chargeCount:1})
})

test('빈 목록은 유효하며 재생성이 필요 없다', () => {
  assert.ok(validItems([]))
  assert.ok(validItems(samples))
  assert.deepEqual(summarize([], date), {monthly:0, annual:0, active:0, upcoming:0, chargeCount:0})
  assert.equal(validItems([{...samples[0], nextDate:'2026-02-31'}]), false)
})

test('D-day는 현지 달력상의 날짜 차이다', () => {
  assert.equal(daysUntil(date, date), 0)
  assert.equal(daysUntil('2027-01-02', '2026-12-31'), 2)
  assert.equal(daysUntil('2026-03-09', '2026-03-07'), 2)
})
