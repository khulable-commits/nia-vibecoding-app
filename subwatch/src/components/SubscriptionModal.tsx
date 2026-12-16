import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { CATEGORIES, todayISO } from '../lib/subscriptions'
import type { Category, Cycle, Subscription } from '../lib/subscriptions'
import { Icon } from './Icon'
import './subscriptions.css'
type ModalProps = {
  item: Subscription | null
  onClose: () => void
  onSave: (item: Subscription) => void
  onDelete: (id: string) => void
}
type Draft = Pick<Subscription, 'name' | 'category' | 'cycle'> & { amount: string; nextDate: string; trialEnd: string; memo: string }
type ValidatedField = 'name' | 'amount' | 'nextDate' | 'trialEnd'
type Errors = Partial<Record<ValidatedField, string>>
const cycles: Cycle[] = ['월간', '연간', '주간']
const focusable = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex="0"]'
function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
function createDraft(item: Subscription | null): Draft {
  return item
    ? { name: item.name, category: item.category, amount: String(item.amount), cycle: item.cycle, nextDate: item.nextDate, trialEnd: item.trialEnd ?? '', memo: item.memo ?? '' }
    : { name: '', category: CATEGORIES[0], amount: '', cycle: '월간', nextDate: todayISO(), trialEnd: '', memo: '' }
}
function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
export function SubscriptionModal(props: ModalProps) {
  return <SubscriptionEditor key={props.item?.id ?? 'new'} {...props} />
}
function SubscriptionEditor({ item, onClose, onSave, onDelete }: ModalProps) {
  const id = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)
  const keepRef = useRef<HTMLButtonElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const didConfirm = useRef(false)
  const [draft, setDraft] = useState(() => createDraft(item))
  const [errors, setErrors] = useState<Errors>({})
  const [attempt, setAttempt] = useState(0)
  const [confirming, setConfirming] = useState(false)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    nameRef.current?.focus()
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      queueMicrotask(() => {
        if (dialog.isConnected || (document.activeElement && document.activeElement !== document.body)) return
        if (previouslyFocused instanceof HTMLElement && previouslyFocused !== document.body && previouslyFocused.isConnected) {
          previouslyFocused.focus()
        } else {
          document.querySelector<HTMLButtonElement>('.sw-section-header .sw-sub-button')?.focus()
        }
      })
    }
  }, [])
  useLayoutEffect(() => {
    if (confirming) {
      didConfirm.current = true
      keepRef.current?.focus()
    } else if (didConfirm.current) {
      deleteRef.current?.focus()
    }
  }, [confirming])
  useEffect(() => {
    if (!attempt) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempt])
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [key]: value }))
    setErrors(current => key in current ? { ...current, [key]: undefined } : current)
  }
  function cancel() {
    if (confirming) setConfirming(false)
    else onClose()
  }
  function keepFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(focusable)]
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (!first || !last) return
    const focus = document.activeElement
    if (event.shiftKey && (focus === first || !controls.includes(focus as HTMLElement))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (focus === last || !controls.includes(focus as HTMLElement))) {
      event.preventDefault()
      first.focus()
    }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: Errors = {}
    const amount = Number(draft.amount)
    const trialControl = event.currentTarget.elements.namedItem('trialEnd') as HTMLInputElement
    if (!draft.name.trim()) nextErrors.name = '구독 이름을 입력해 주세요.'
    if (!draft.amount || !Number.isFinite(amount) || amount <= 0) nextErrors.amount = '금액은 0원보다 커야 합니다.'
    else if (!Number.isSafeInteger(amount)) nextErrors.amount = '금액을 원 단위의 정수로 입력해 주세요.'
    if (!isValidDate(draft.nextDate)) nextErrors.nextDate = '올바른 다음 결제일을 입력해 주세요.'
    if (trialControl.validity.badInput || (draft.trialEnd && !isValidDate(draft.trialEnd))) {
      nextErrors.trialEnd = '올바른 무료체험 종료일을 입력해 주세요.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setAttempt(current => current + 1)
      return
    }
    onSave({
      id: item?.id ?? makeId(),
      name: draft.name.trim(),
      category: draft.category,
      amount,
      cycle: draft.cycle,
      nextDate: draft.nextDate,
      trialEnd: draft.trialEnd,
      memo: draft.memo.trim(),
      cancelled: item?.cancelled ?? false,
    })
  }
  function errorProps(field: ValidatedField, describedBy?: string) {
    return {
      'aria-invalid': errors[field] ? true : undefined,
      'aria-describedby': [describedBy, errors[field] ? `${id}-${field}-error` : undefined].filter(Boolean).join(' ') || undefined,
    }
  }
  function errorText(field: ValidatedField) {
    return errors[field] ? <span className="sw-form-error" id={`${id}-${field}-error`}>{errors[field]}</span> : null
  }
  return (
    <dialog
      className="sw-sub-dialog"
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={event => { event.preventDefault(); cancel() }}
      onKeyDown={keepFocus}
    >
      {confirming && item ? (
        <div className="sw-sub-confirm">
          <div className="sw-sub-modal-heading">
            <div>
              <span className="sw-sub-confirm-icon" aria-hidden="true"><Icon name="trash" size={22} /></span>
              <h2 id={`${id}-title`}>구독을 삭제할까요?</h2>
              <p id={`${id}-description`}><strong>‘{item.name}’</strong>을(를) 목록에서 삭제합니다. 삭제한 구독은 되돌릴 수 없어요.</p>
            </div>
            <button type="button" className="sw-icon-button" onClick={cancel} aria-label="삭제 확인 닫기"><Icon name="x" size={20} /></button>
          </div>
          <div className="sw-sub-modal-footer">
            <div className="sw-sub-modal-commit">
              <button type="button" ref={keepRef} className="sw-sub-button sw-sub-button--secondary" onClick={cancel}>취소</button>
              <button type="button" className="sw-sub-button sw-sub-button--danger" onClick={() => onDelete(item.id)}>삭제하기</button>
            </div>
          </div>
        </div>
      ) : (
        <form ref={formRef} onSubmit={save} noValidate>
          <div className="sw-sub-modal-heading">
            <div>
              <p className="sw-section-eyebrow">SUBSCRIPTIONS</p>
              <h2 id={`${id}-title`}>{item ? '구독 수정' : '구독 추가'}</h2>
              <p id={`${id}-description`}>결제 정보와 다음 결제일을 기록해 보세요.</p>
            </div>
            <button type="button" className="sw-icon-button" onClick={onClose} aria-label="구독 편집 닫기"><Icon name="x" size={20} /></button>
          </div>
          <div className="sw-sub-form">
            <div className="sw-form-field sw-form-field--wide">
              <label htmlFor={`${id}-name`}>구독 이름</label>
              <input id={`${id}-name`} ref={nameRef} type="text" value={draft.name} onChange={event => update('name', event.target.value)} required maxLength={100} placeholder="예: 비디오 스트리밍 A" {...errorProps('name')} />
              {errorText('name')}
            </div>
            <div className="sw-form-field">
              <label htmlFor={`${id}-category`}>카테고리</label>
              <select id={`${id}-category`} value={draft.category} onChange={event => update('category', event.target.value as Category)} required>
                {CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
            <div className="sw-form-field">
              <label htmlFor={`${id}-cycle`}>결제 주기</label>
              <select id={`${id}-cycle`} value={draft.cycle} onChange={event => update('cycle', event.target.value as Cycle)} required>
                {cycles.map(cycle => <option key={cycle} value={cycle}>{cycle}</option>)}
              </select>
            </div>
            <div className="sw-form-field">
              <label htmlFor={`${id}-amount`}>결제 금액 (원)</label>
              <input id={`${id}-amount`} type="number" inputMode="numeric" value={draft.amount} onChange={event => update('amount', event.target.value)} required min={1} step={1} placeholder="예: 12900" {...errorProps('amount')} />
              {errorText('amount')}
            </div>
            <div className="sw-form-field">
              <label htmlFor={`${id}-nextDate`}>다음 결제일</label>
              <input id={`${id}-nextDate`} type="date" value={draft.nextDate} onChange={event => update('nextDate', event.target.value)} required max="9999-12-31" {...errorProps('nextDate')} />
              {errorText('nextDate')}
            </div>
            <div className="sw-form-field sw-form-field--wide">
              <label htmlFor={`${id}-trialEnd`}>무료체험 종료일 <span>선택</span></label>
              <input id={`${id}-trialEnd`} name="trialEnd" type="date" value={draft.trialEnd} onChange={event => update('trialEnd', event.target.value)} max="9999-12-31" {...errorProps('trialEnd', `${id}-trial-hint`)} />
              {errorText('trialEnd')}
              <small id={`${id}-trial-hint`}>체험 종료일을 첫 유료 결제일로 계산합니다.</small>
            </div>
            <div className="sw-form-field sw-form-field--wide">
              <label htmlFor={`${id}-memo`}>메모 <span>선택</span></label>
              <textarea id={`${id}-memo`} value={draft.memo} onChange={event => update('memo', event.target.value)} rows={2} maxLength={1000} placeholder="기억해 둘 내용을 입력하세요." />
            </div>
          </div>
          <div className="sw-sub-modal-footer">
            {item && <button type="button" ref={deleteRef} className="sw-sub-button sw-sub-button--delete" onClick={() => setConfirming(true)}><Icon name="trash" size={16} /> 삭제</button>}
            <div className="sw-sub-modal-commit">
              <button type="button" className="sw-sub-button sw-sub-button--secondary" onClick={onClose}>취소</button>
              <button type="submit" className="sw-sub-button sw-sub-button--primary">저장하기</button>
            </div>
          </div>
        </form>
      )}
    </dialog>
  )
}
