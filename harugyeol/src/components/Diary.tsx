import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { dateLabel, EMOTIONS } from '../lib/journal'
import type { Emotion } from '../lib/journal'
import type { useJournal } from '../lib/useJournal'
import { Icon } from './Icon'
import { MoodFace } from './MoodFace'
import { DiaryNotes } from './DiaryNotes'
import './diary.css'
type DiaryProps = { day: string; today: string; journal: ReturnType<typeof useJournal> }
type Draft = { text: string; emotion: Emotion | null }
type Issue = { message: string; field?: 'text' | 'emotion' }
type DayState = {
  draft?: Draft
  action?: 'saving' | 'deleting'
  issue?: Issue
  notice?: string
  revealing?: boolean
}
const MAX_LENGTH = 500
function DeleteDialog({ day, busy, dirty, error, onClose, onDelete }: {
  day: string
  busy: boolean
  dirty: boolean
  error: string
  onClose: () => void
  onDelete: () => void
}) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    cancel.current?.focus()
    return () => node?.close()
  }, [])
  return (
    <dialog className="diary-delete-dialog" ref={dialog} aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`} onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}>
      <div className="diary-dialog-icon"><Icon name="trash" size={20} /></div>
      <h2 id={`${id}-title`}>이 기록을 삭제할까요?</h2>
      <p id={`${id}-description`}>{dateLabel(day)}의 기록과 마음 한마디가 함께 삭제돼요. 삭제한 기록은 되돌릴 수 없어요.{dirty ? ' 저장하지 않은 수정 내용도 지워져요.' : ''}</p>
      {error && <p className="diary-inline-error" role="alert">{error}</p>}
      <div className="diary-dialog-actions">
        <button type="button" className="diary-quiet-button" ref={cancel} disabled={busy} onClick={onClose}>취소</button>
        <button type="button" className="diary-primary-button diary-delete-confirm" disabled={busy} onClick={onDelete}>
          {busy ? '삭제 중…' : '삭제하기'}
        </button>
      </div>
    </dialog>
  )
}
export default function Diary({ day, today, journal }: DiaryProps) {
  const id = useId()
  const [days, setDays] = useState<Record<string, DayState>>({})
  const [confirmDay, setConfirmDay] = useState<string | null>(null)
  const textInput = useRef<HTMLTextAreaElement>(null)
  const moodInput = useRef<HTMLInputElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const locks = useRef(new Set<string>())
  const revealTimers = useRef(new Map<string, number>())
  const mounted = useRef(false)
  const saved = journal.entries.find((entry) => entry.date === day)
  const current = days[day] ?? {}
  const { text, emotion } = current.draft ?? { text: saved?.text ?? '', emotion: saved?.emotion ?? null }
  const clean = text.trim()
  const size = [...clean].length
  const overLimit = size > MAX_LENGTH
  const isToday = day === today
  const busy = Boolean(current.action)
  const dirty = Boolean(current.draft && (text !== (saved?.text ?? '') || emotion !== (saved?.emotion ?? null)))
  const anyDirty = Object.entries(days).some(([date, { draft }]) => {
    if (!draft) return false
    const entry = journal.entries.find((item) => item.date === date)
    return draft.text !== (entry?.text ?? '') || draft.emotion !== (entry?.emotion ?? null)
  })
  useEffect(() => {
    mounted.current = true
    const timers = revealTimers.current
    return () => {
      mounted.current = false
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
    }
  }, [])
  useEffect(() => {
    if (!anyDirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [anyDirty])
  useEffect(() => {
    setConfirmDay((previous) => previous === day ? previous : null)
  }, [day])
  function change(date: string, patch: Partial<DayState>) {
    setDays((previous) => ({ ...previous, [date]: { ...previous[date], ...patch } }))
  }
  function edit(draft: Draft) {
    if (locks.current.has(day)) return
    change(day, { draft, issue: undefined, notice: undefined })
  }
  function clearReveal(date: string) {
    const timer = revealTimers.current.get(date)
    if (timer !== undefined) window.clearTimeout(timer)
    revealTimers.current.delete(date)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locks.current.has(day) || journal.loading || journal.loadError) return
    if (!clean || overLimit || clean.includes('\0')) {
      const message = !clean ? '마음에 남은 순간을 한 줄 이상 적어 주세요.'
        : overLimit ? '기록은 500자 이내로 적어 주세요.' : '기록에 사용할 수 없는 문자가 있어요.'
      change(day, { issue: { message, field: 'text' }, notice: undefined })
      textInput.current?.focus()
      return
    }
    if (!emotion) {
      change(day, { issue: { message: '지금 마음에 가까운 감정을 하나 골라 주세요.', field: 'emotion' }, notice: undefined })
      moodInput.current?.focus()
      return
    }
    locks.current.add(day)
    change(day, { action: 'saving', issue: undefined, notice: undefined })
    try {
      await journal.save(day, clean, emotion)
      if (!mounted.current) return
      clearReveal(day)
      change(day, { draft: undefined, action: undefined, notice: '기록을 저장했어요.', revealing: true })
      const timer = window.setTimeout(() => {
        revealTimers.current.delete(day)
        change(day, { revealing: false })
      }, 1000)
      revealTimers.current.set(day, timer)
    } catch {
      if (mounted.current) change(day, {
        action: undefined,
        issue: { message: '기록을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' },
      })
    } finally {
      locks.current.delete(day)
    }
  }
  function closeDelete() {
    setConfirmDay(null)
    const button = deleteButton.current
    window.requestAnimationFrame(() => button?.focus())
  }
  async function remove() {
    if (!saved || confirmDay !== day || locks.current.has(day) || journal.loadError || journal.loading) return
    const input = textInput.current
    locks.current.add(day)
    change(day, { action: 'deleting', issue: undefined, notice: undefined })
    try {
      await journal.remove(day)
      if (!mounted.current) return
      clearReveal(day)
      change(day, { draft: undefined, action: undefined, notice: '기록을 삭제했어요.', revealing: false })
      setConfirmDay((previous) => previous === day ? null : previous)
      window.requestAnimationFrame(() => input?.focus())
    } catch {
      if (mounted.current) change(day, {
        action: undefined,
        issue: { message: '기록을 삭제하지 못했어요. 다시 시도해 주세요.' },
      })
    } finally {
      locks.current.delete(day)
    }
  }
  const textError = current.issue?.field === 'text' ? current.issue.message : (overLimit ? '기록은 500자 이내로 적어 주세요.' : '')
  const moodError = current.issue?.field === 'emotion' ? current.issue.message : ''
  const editingDisabled = busy || journal.loading
  const confirmationOpen = confirmDay === day && Boolean(saved)
  return (
    <div className="diary-grid">
      <section className="diary-card diary-paper" aria-labelledby={`${id}-title`}>
        <header className="diary-paper-header">
          <div>
            <p className="diary-eyebrow">DAILY JOURNAL</p>
            <h2 id={`${id}-title`}>
              <label htmlFor={`${id}-text`}>{isToday ? '오늘의 한 줄' : '그날의 한 줄'}</label>
              <Icon name="pen" size={17} />
            </h2>
          </div>
          <time className="diary-date" dateTime={day}><Icon name="calendar" size={15} />{dateLabel(day)}</time>
        </header>
        <form key={day} className="page-enter" onSubmit={submit} noValidate>
          {journal.loading && <p className="diary-load-status" role="status">기록을 불러오는 중이에요…</p>}
          {journal.loadError && <div className="diary-load-status" role="alert">
            <span>저장된 기록을 불러오지 못했어요.</span>
            <button className="diary-text-button" type="button" onClick={() => void journal.load()}>다시 불러오기</button>
          </div>}
          <div className="diary-writing" data-invalid={Boolean(textError)}>
            <textarea id={`${id}-text`} ref={textInput} rows={3} value={text} required disabled={editingDisabled}
              aria-invalid={Boolean(textError)} aria-describedby={`${id}-count${textError ? ` ${id}-text-error` : ''}`}
              placeholder={isToday ? '오늘 하루, 어떤 순간이 마음에 남았나요?' : '그날 하루, 어떤 순간이 마음에 남았나요?'}
              onChange={(event) => edit({ text: event.target.value, emotion })} />
            <span className="diary-count" id={`${id}-count`}>{size} / {MAX_LENGTH}</span>
          </div>
          {textError && <p id={`${id}-text-error`} className="diary-inline-error" role="alert">{textError}</p>}
          <fieldset className="diary-moods" disabled={editingDisabled} aria-invalid={Boolean(moodError)}
            aria-describedby={moodError ? `${id}-mood-error` : undefined}>
            <legend>{isToday ? '오늘의 감정' : '그날의 감정'}</legend>
            <div className="diary-mood-options">
              {EMOTIONS.map((mood, index) => (
                <label key={mood} className="diary-mood" data-mood={mood}>
                  <input type="radio" name={`${id}-emotion`} value={mood} checked={emotion === mood} required
                    ref={index === 0 ? moodInput : undefined} onChange={() => edit({ text, emotion: mood })} />
                  <span className="diary-mood-chip"><MoodFace emotion={mood} size={27} />{mood}</span>
                </label>
              ))}
            </div>
            {moodError && <p id={`${id}-mood-error`} className="diary-inline-error" role="alert">{moodError}</p>}
          </fieldset>
          {current.issue && !current.issue.field && !confirmationOpen && <p className="diary-inline-error" role="alert">{current.issue.message}</p>}
          <div className="diary-paper-footer">
            <div className="diary-form-status" role="status">
              {current.notice ? <><Icon name="check" size={16} />{current.notice}</> : dirty ? '아직 저장하지 않은 내용이 있어요.' : null}
            </div>
            <div className="diary-paper-actions">
              {saved && <button className="diary-quiet-button" type="button" ref={deleteButton} disabled={editingDisabled || journal.loadError}
                onClick={() => { change(day, { issue: undefined }); setConfirmDay(day) }}>
                <Icon name="trash" size={16} />삭제
              </button>}
              <button className="diary-primary-button" type="submit" disabled={editingDisabled || journal.loadError}>
                <Icon name="feather" size={17} />{current.action === 'saving' ? '저장 중…' : saved ? '수정 저장' : '기록 저장'}
              </button>
            </div>
          </div>
        </form>
      </section>
      <DiaryNotes day={day} today={today} entry={saved} revealing={Boolean(current.revealing)} loading={journal.loading}
        loadError={journal.loadError} revision={journal.revision} chosen={emotion} disabled={editingDisabled}
        onChoose={(mood) => edit({ text, emotion: mood })} />
      {confirmationOpen && <DeleteDialog key={day} day={day} busy={current.action === 'deleting'} dirty={dirty}
        error={current.issue?.message ?? ''} onClose={closeDelete} onDelete={() => void remove()} />}
    </div>
  )
}
