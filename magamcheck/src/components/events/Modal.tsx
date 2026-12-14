import { useEffect, useRef, type ReactNode } from 'react'
import Icon from '../Icon'

export default function Modal({ title, subtitle, busy, close, children, small = false }: {
  title: string; subtitle?: string; busy: boolean; close: () => void; children: ReactNode; small?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement as HTMLElement | null
    dialog?.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus()
    }
  }, [])
  return <dialog ref={ref} className={`event-dialog ${small ? 'small-dialog' : ''}`} aria-labelledby="dialog-heading"
    onCancel={e => { e.preventDefault(); if (!busy) close() }} onClick={e => {
      if (busy || e.target !== e.currentTarget) return
      const box = e.currentTarget.getBoundingClientRect()
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) close()
    }}>
    <div className="dialog-heading"><div>
      <h2 id="dialog-heading">{title}</h2>{subtitle && <p>{subtitle}</p>}
    </div><button className="icon-plain" aria-label="닫기" onClick={close} disabled={busy}><Icon name="close"/></button></div>
    {children}
  </dialog>
}
