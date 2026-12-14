import type { CSSProperties } from 'react'
const shapes = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  chat: <path d="M20 14a3 3 0 0 1-3 3H9l-5 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>,
  spark: <><path d="m13 3 2.3 6.7L22 12l-6.7 2.3L13 21l-2.3-6.7L4 12l6.7-2.3zM4 2v5M1.5 4.5h5"/></>,
  search: <><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5"/></>,
  pen: <><path d="m14.5 5.5 4 4M4 20l5-1 12-12-4-4L5 15z"/></>,
  clock: <><circle cx="12" cy="12" r="8.5"/><path d="M12 6.5V12l4 2"/></>,
  history: <><path d="M4 10a8 8 0 1 1 1 8M3 5v5h5M12 7v5l3 2"/></>,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5"/>,
  external: <path d="M6 18 18 6M7 6h11v11"/>,
  down: <path d="m7 10 5 5 5-5"/>,
  sort: <><path d="M5 5v14m-3-3 3 3 3-3M11 6h10M11 11h7M11 16h4"/></>,
  chart: <><path d="M4 19V12M10 19V7M16 19V3"/></>,
  trend: <><path d="m3 16 6-6 4 3 8-9M15 4h6v6"/></>,
  pin: <><path d="m9 3 10 4-2 2-1 5 1 3-10-4 3-2 2-5zM10 15l-4 6"/></>,
  terminal: <><path d="m4 6 6 6-6 6M13 18h7"/></>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 2.2M12 16.5v.4"/></>,
  check: <path d="m5 12 4 4 10-10"/>,
  bulb: <><path d="M8 16c0-3-3-3.5-3-8a7 7 0 0 1 14 0c0 4.5-3 5-3 8zM9 19h6M10 22h4"/></>,
  enter: <><path d="M20 5v10H5m5-5-5 5 5 5"/></>,
  layers: <><path d="m3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5"/></>,
  folder: <path d="M3 7V5h7l2 3h9v12H3z"/>,
  star: <path d="m12 3 2.8 5.7 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z"/>,
}
export type IconName = keyof typeof shapes
export function Icon({name,size=18,style}: {name:IconName;size?:number;style?:CSSProperties}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>{shapes[name]}</svg>
}
export const categoryIcon: Record<string,IconName> = {전체:'grid',대화:'chat',개인비서:'spark',검색:'search',창작:'pen'}
