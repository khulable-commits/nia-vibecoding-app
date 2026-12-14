import { useId } from 'react'
export function ServiceLogo({logo,name,size=48}:{logo:string;name:string;size?:number}) {
  const id = useId().replace(/:/g,'')
  const key = logo.toLowerCase()
  return <span className={'service-logo logo-' + key} style={{width:size,height:size}} aria-hidden="true">
    <svg viewBox="0 0 48 48" width="76%" height="76%" fill="none">
      {key === 'chatgpt' ? <g stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round">
        {[0,60,120,180,240,300].map(a=><path key={a} transform={`rotate(${a} 24 24)`}
          d="M24 6.3C17.1.8 8.3 5.4 8.5 13.1v12.4l15.2 8.8 6.6-3.8V17.4l-6.4-3.7-9.1 5.2"/>)}
      </g> : key === 'claude' ? <g fill="currentColor">
        {Array.from({length:16},(_,i)=><path key={i} d={`M22.4 24 22 ${i%3===0 ? 2:4}l3.3-.5L25.5 24Z`}
          transform={`rotate(${i*22.5+i%3*2} 24 24)`}/>)}
      </g> : key === 'gemini' ? <><defs><linearGradient id={id} x1="0" y1=".85" x2="1" y2=".15" gradientUnits="objectBoundingBox"><stop stopColor="#59b8ff"/><stop offset=".4" stopColor="#6e8af1"/><stop offset=".7" stopColor="#a394f1"/><stop offset="1" stopColor="#e7a3cd"/></linearGradient></defs>
        <path d="M24 1c2.8 14.5 8.5 20.3 23 23-14.5 2.7-20.2 8.6-23 23C21.2 32.6 15.4 26.7 1 24 15.4 21.3 21.2 15.5 24 1Z" fill={`url(#${id})`}/></>
      : key === 'perplexity' ? <g stroke="currentColor" strokeWidth="2.15" strokeLinejoin="miter"><path d="M10 5v10h26V5L10 29v-3M10 5l26 24M23 2v44M5 16h36v20h-6M10 36H5M11 27l12-12 12 12v16L23 32 11 43z"/></g>
      : key === 'grok' ? <g fill="currentColor"><path d="m6 38 28-32h9L14 38z"/><path d="M32 7C15-2 0 15 7 31l4-4C7 14 19 4 29 10zm-14 32C34 48 50 30 41 15l-4 5c4 11-5 22-16 16z"/></g>
      : key === 'pickle' ? <g transform="rotate(35 24 24)"><path d="M15.5 13C13 2 28-2 32.5 9c4 12 2 27-5 34-6 6-16 0-13-6 5-10 4-17 1-24z" fill="currentColor"/><g fill="#558836"><ellipse cx="23" cy="10" rx="1.5" ry="2"/><circle cx="27" cy="19" r="1.7"/><ellipse cx="23" cy="28" rx="1.4" ry="2"/><circle cx="21" cy="38" r="1.5"/></g></g>
      : key === 'muse' ? <g stroke="currentColor" strokeWidth="4" strokeLinecap="round"><path d="m4 32 5-17 6 20 7-24 5 22 8-18 6 15"/></g>
      : <text x="24" y="34" textAnchor="middle" fontSize="30" fontWeight="700" fill="currentColor">{name.charAt(0)}</text>}
    </svg>
  </span>
}
export function OrbitMark() {
  return <svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true" fill="none">
    <g transform="rotate(-27 20 20)" stroke="currentColor" strokeWidth="3.8">
      <ellipse cx="20" cy="20" rx="18" ry="7.8"/><ellipse cx="20" cy="20" rx="10" ry="13.8"/></g>
    <circle cx="33.6" cy="7.8" r="3.1" fill="currentColor" stroke="var(--color-bg)" strokeWidth="1.6"/>
  </svg>
}
