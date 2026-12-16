import { useEffect, useRef, useState } from 'react'
import { presets } from '../lib/presets'
import { Icon } from './Icons'

export const sampleIcons = ['users', 'sliders', 'box'] as const
export type SampleTarget = 'A' | 'B' | 'both'
type Props = { target: SampleTarget; onClose: () => void; onApply: (index: number, target: SampleTarget) => void }
export default function SampleDialog({target, onClose, onApply}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState(0)
  const [applyTo, setApplyTo] = useState<SampleTarget>(target)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog className="sample-dialog" ref={ref} onCancel={onClose} aria-labelledby="samples-title"
    onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="dialog-inner">
      <div className="dialog-title"><span className="section-icon"><Icon name="grid" size={20}/></span>
        <h2 id="samples-title">샘플 불러오기</h2>
        <button className="icon-button" onClick={onClose} aria-label="닫기"><Icon name="close"/></button>
      </div>
      <p>서로 다른 두 JSON으로 비교 기능을 살펴보세요.</p>
      <div className="sample-options" role="group" aria-label="샘플 선택">{presets.map((preset, i) =>
        <button key={preset.id} className={selected === i ? 'selected' : ''} aria-pressed={selected === i}
          onClick={() => setSelected(i)}><Icon name={sampleIcons[i]} size={20}/><span>{preset.name}</span>
          {selected === i && <Icon name="check"/>}</button>)}
      </div>
      <label className="target-label">적용할 패널
        <select value={applyTo} onChange={e => setApplyTo(e.target.value as SampleTarget)}>
          <option value="both">A와 B 모두</option><option value="A">A · 원본만</option><option value="B">B · 비교 대상만</option>
        </select>
      </label>
      <small>선택한 패널의 내용을 샘플로 바꿉니다.</small>
      <div className="dialog-actions"><button className="secondary" onClick={onClose}>취소</button>
        <button className="primary" onClick={() => onApply(selected,applyTo)}>불러오기 <Icon name="arrow"/></button>
      </div>
    </div>
  </dialog>
}
