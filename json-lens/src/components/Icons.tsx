import type { CSSProperties } from 'react'

type Name = 'compare' | 'branch' | 'code' | 'users' | 'sliders' | 'box' | 'grid' | 'sun' | 'moon' | 'path' | 'return' | 'check' | 'close' | 'arrow' | 'keyboard' | 'shield' | 'file'
const paths: Record<Name, React.ReactNode> = {
  compare: <><path d="M4 7h15l-4-4M20 17H5l4 4" /></>,
  branch: <><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 7v10m0-5h5a7 7 0 0 0 7-3"/></>,
  code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/></>,
  users: <><circle cx="9" cy="8" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3c2 0 3 2 3 5"/></>,
  sliders: <><path d="M4 6h7m4 0h5M4 12h1m4 0h11M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></>,
  box: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v9l9 5 9-5V8m-9 5v9M7 5.8l9 5"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
  moon: <path d="M20.5 14a8.6 8.6 0 0 1-10.5-11A9 9 0 1 0 20.5 14Z"/>,
  path: <><path d="M7 3H5c-1 0-1 1-1 3v3l-2 3 2 3v3c0 2 0 3 1 3h2m10-18h2c1 0 1 1 1 3v3l2 3-2 3v3c0 2 0 3-1 3h-2"/><circle cx="12" cy="12" r="1.5"/></>,
  return: <path d="M20 5v8H5m5-5-5 5 5 5"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  keyboard: <><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h1m4 0h1m4 0h1M6 12h1m4 0h1m4 0h1m-9 3h8"/></>,
  shield: <><path d="m12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5z"/><path d="m8 12 3 3 5-6"/></>,
  file: <><path d="M15 3H5v18h14V7l-4-4Zm-1 0v5h5M8 12h8m-8 4h6"/></>,
}
export function Icon({name,size=16,style}:{name:Name;size?:number;style?:CSSProperties}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
    {paths[name]}
  </svg>
}
export function Logo({small=false}:{small?:boolean}) {
  return <span className={`brand-mark ${small?'small':''}`} aria-hidden="true">
    <svg width="75%" height="75%" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M11 5H9.4C7 5 7.7 8 7.7 11c0 2-1.4 3.5-3.4 4 2 .5 3.4 2 3.4 4 0 3-.7 6 1.7 6H11M19 5h1.6c2.4 0 1.7 3 1.7 6 0 2 1.4 3.5 3.4 4-2 .5-3.4 2-3.4 4 0 3 .7 6-1.7 6H19"/>
      <path d="m16.4 10-2.8 10" strokeWidth="1.5" opacity=".8"/>
    </svg>
  </span>
}
