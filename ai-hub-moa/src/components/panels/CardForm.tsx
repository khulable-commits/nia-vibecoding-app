import { useState } from 'react'
import type { Card, CardInput } from '../../types'
import { categories } from '../../types'
interface Props {
  card: Card | null
  onSave: (input:CardInput)=>Promise<void>
  onClose: ()=>void
  busy: boolean
}
const blank:CardInput = {name:'',description:'',category:'대화',url:'',deeplink:''}
const keys = ['name','description','category','url','deeplink'] as const
const fields:Record<keyof CardInput,{label:string;hint:string;max:number}> = {
  name:{label:'서비스 이름',hint:'예: 나의 AI 도우미',max:100},
  description:{label:'한 줄 설명',hint:'이 AI로 어떤 일을 할 수 있나요?',max:400},
  category:{label:'카테고리',hint:'',max:10},
  url:{label:'웹 주소',hint:'https://',max:2048},
  deeplink:{label:'앱 딥링크',hint:'설치된 앱을 여는 링크',max:2048},
}
function validate(form:CardInput) {
  const errors:Partial<Record<keyof CardInput,string>> = {}
  if (!form.name.trim()) errors.name = '서비스 이름을 입력해 주세요.'
  if (!form.description.trim()) errors.description = '짧은 설명을 입력해 주세요.'
  try {
    const url = new URL(form.url.trim())
    if (!['http:','https:'].includes(url.protocol) || !url.hostname || url.username || /[\s\\]/.test(form.url.trim())) throw Error()
  } catch { errors.url = 'https:// 또는 http://로 시작하는 웹 주소를 입력해 주세요.' }
  if (form.deeplink.trim()) {
    try {
      const link = new URL(form.deeplink.trim())
      if (/^(javascript|data|file|vbscript|about|blob|chrome|edge|intent):$/i.test(link.protocol)
        || /[\s\\]/.test(form.deeplink.trim()) || !form.deeplink.includes('://')) throw Error()
    } catch { errors.deeplink = '앱에서 제공하는 올바른 딥링크를 입력해 주세요.' }
  }
  return errors
}
export default function CardForm({card,onSave,onClose,busy}:Props) {
  const [form,setForm] = useState<CardInput>(card ? {...card} : {...blank})
  const [errors,setErrors] = useState<Partial<Record<keyof CardInput,string>>>({})
  const change = (key:keyof CardInput,value:string) => {
    setForm(previous=>({...previous,[key]:value}))
    setErrors(previous=>({...previous,[key]:undefined}))
  }
  return <form className="card-form" noValidate onSubmit={e=>{
    e.preventDefault()
    if (busy) return
    const found = validate(form)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById('card-field-'+first)?.focus(); return }
    const input = Object.fromEntries(keys.map(key=>[key,form[key].trim()])) as unknown as CardInput
    void onSave(input)
  }}>
    {card && !card.url && <div className="address-note">사용할 서비스의 웹 주소를 설정해 주세요.</div>}
    {keys.map(key=><div className="form-field" key={key}>
      <label htmlFor={'card-field-'+key}>{fields[key].label}{key === 'deeplink' && <small>선택</small>}</label>
      {key === 'category' ? <select id={'card-field-'+key} value={form.category} onChange={e=>change(key,e.target.value)}>
        {categories.filter(c=>c!=='전체').map(c=><option key={c} value={c}>{c}</option>)}
      </select> : <input id={'card-field-'+key} value={form[key]} maxLength={fields[key].max}
        aria-required={key !== 'deeplink'} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? 'error-'+key : undefined}
        autoComplete="off" type={key === 'url' ? 'url' : 'text'} placeholder={fields[key].hint}
        onChange={e=>change(key,e.target.value)}/>}
      {errors[key] && <span className="field-error" id={'error-'+key}>{errors[key]}</span>}
    </div>)}
    <div className="panel-actions"><button type="button" onClick={onClose} disabled={busy}>취소</button>
      <button type="submit" className="accent-solid" disabled={busy}>{busy ? '저장하는 중…' : card ? '변경사항 저장' : 'AI 등록'}</button></div>
  </form>
}
