import { useState, type FormEvent } from 'react'
import type { EventItem, EventDraft } from '../../lib/events'
import Modal from './Modal'
import Icon from '../Icon'
import './dialog.css'
const fields: { key: keyof Omit<EventDraft, 'status'>; label: string; hint?: string; date?: boolean }[] = [
  { key: 'title', label: '이벤트 이름', hint: '예: 초록생활 실천 인증 이벤트' },
  { key: 'organizer', label: '주최 기관·브랜드', hint: '주최 기관 또는 브랜드 이름' },
  { key: 'prize', label: '경품 내용', hint: '예: 친환경 생활용품 키트' },
  { key: 'deadline', label: '응모 마감일', date: true },
  { key: 'announcement', label: '발표일', date: true },
]
type Errors = Partial<Record<keyof EventDraft, string>>
export function EventForm({ event, close, onSave }: {
  event?: EventItem; close: () => void; onSave: (draft: EventDraft, id?: number) => Promise<void>
}) {
  const [draft, setDraft] = useState<EventDraft>({
    title: event?.title || '', organizer: event?.organizer || '', prize: event?.prize || '',
    deadline: event?.deadline || '', announcement: event?.announcement || '', status: event?.status || '응모함',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function change(key: keyof EventDraft, value: string) {
    setDraft(prev => ({ ...prev, [key]: value }))
    setErrors(prev => ({ ...prev, [key]: '' }))
    setError('')
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const problems: Errors = {}
    fields.forEach(({ key, label, date }) => {
      if (!draft[key].trim()) problems[key] = date ? `${label}을 선택해 주세요.` : `${label} 항목을 입력해 주세요.`
      else if (date && !/^\d{4}-\d{2}-\d{2}$/.test(draft[key])) problems[key] = '올바른 날짜를 선택해 주세요.'
    })
    if (draft.deadline && draft.announcement && draft.announcement < draft.deadline) {
      problems.announcement = '발표일은 마감일과 같거나 이후여야 해요.'
    }
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) { document.getElementById(`field-${first}`)?.focus(); return }
    setBusy(true)
    setError('')
    try {
      await onSave({ ...draft, title: draft.title.trim(), organizer: draft.organizer.trim(), prize: draft.prize.trim() }, event?.id)
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장하지 못했어요. 다시 시도해 주세요.')
      setBusy(false)
    }
  }
  return <Modal title={event ? '이벤트 수정' : '이벤트 등록'} subtitle="이벤트 정보와 일정을 입력해 주세요."
    close={close} busy={busy}>
    <form noValidate onSubmit={submit}>
      <div className="form-grid">{fields.map(({ key, label, hint, date }) => <div key={key} className={date ? 'form-field half' : 'form-field'}>
        <label htmlFor={`field-${key}`}>{label}<span aria-hidden="true"> *</span></label>
        <input type={date ? 'date' : 'text'} id={`field-${key}`} required disabled={busy} autoFocus={key === 'title'}
          maxLength={key === 'prize' ? 300 : 120} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `error-${key}` : undefined}
          min={key === 'announcement' ? draft.deadline : undefined} max={date ? '9999-12-31' : undefined}
          placeholder={hint} value={draft[key]} onChange={e => change(key, e.target.value)}/>
        {errors[key] && <small className="field-error" id={`error-${key}`}>{errors[key]}</small>}
      </div>)}
      <div className="form-field"><label htmlFor="field-status">진행 상태</label>
        <select id="field-status" value={draft.status} disabled={busy} onChange={e => change('status', e.target.value)}>
          <option>응모함</option><option>당첨</option><option>미당첨</option>
        </select>
      </div></div>
      {error && <p className="form-alert" role="alert">{error}</p>}
      <div className="dialog-actions"><button type="button" className="secondary-action" onClick={close} disabled={busy}>취소</button>
        <button type="submit" className="primary-action" disabled={busy}>{busy ? '저장 중…' : event ? '수정 저장' : '이벤트 등록'}</button>
      </div>
    </form>
  </Modal>
}
export function DeleteDialog({ event, close, onDelete }: {
  event: EventItem; close: () => void; onDelete: (id: number) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function remove() {
    if (busy) return
    setBusy(true)
    try { await onDelete(event.id); close() }
    catch (err) { setError(err instanceof Error ? err.message : '삭제하지 못했어요.'); setBusy(false) }
  }
  return <Modal title="이벤트를 삭제할까요?" busy={busy} close={close} small>
    <div className="delete-content"><div className="delete-target"><Icon name="calendar" size={18}/><strong>{event.title}</strong></div>
      <p>이 이벤트의 일정과 응모 기록이 삭제됩니다. 삭제한 내용은 복구할 수 없어요.</p>
      {error && <p className="form-alert" role="alert">{error}</p>}
    </div>
    <div className="dialog-actions"><button className="secondary-action" onClick={close} disabled={busy}>취소</button>
      <button className="danger-action" onClick={() => void remove()} disabled={busy}>{busy ? '삭제 중…' : '삭제하기'}</button>
    </div>
  </Modal>
}
