import type { ReactNode } from 'react'
const paths: Record<string, ReactNode> = {
  book: <><path d="M3 5.5c3.4-1.2 6-.3 9 1.3 3-1.6 5.6-2.5 9-1.3v13c-3.3-1-6.2-.3-9 1.5-2.8-1.8-5.7-2.5-9-1.5z"/><path d="M12 7v13"/></>,
  journal: <><rect x="5" y="3.5" width="14.5" height="17" rx="2"/><path d="M8.5 3.5v17M12 8h4M12 11h3"/></>,
  chart: <><path d="M4 4v16h17M8 16v-5m5 5V6m5 10v-8"/></>,
  calendar: <><rect x="3.3" y="5.5" width="17.4" height="15" rx="2.3"/><path d="M7.5 3.5v4m9-4v4M4 10h16M8 14h2m4 0h2"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4.5 16v4h15v-4"/></>,
  pen: <><path d="m4 16-.8 4.8 4.8-1L20 7.6a1.6 1.6 0 0 0 0-2.3L18.5 4a1.6 1.6 0 0 0-2.3 0zM14 6l4 4M4 16l4 4"/></>,
  feather: <><path d="M5 21 17 7M7 18C1 8 11 3 21 3c-.5 8-4.4 16-14 15Z"/><path d="m11 14 .2-4.5m2 2.2 4-.4"/></>,
  'chevron-left': <path d="m14.5 6-6 6 6 6"/>,
  'chevron-right': <path d="m9.5 6 6 6-6 6"/>,
  'arrow-right': <path d="M4 12h16m-6-6 6 6-6 6"/>,
  sparkles: <><path d="m9.5 4 1.9 5.7 5.6 2-5.6 2-1.9 5.8-2-5.8L2 11.7l5.5-2Z"/><path d="m18.5 2 .9 3 3.1 1-3.1 1-.9 3-.9-3-3-1 3-1Z"/></>,
  sprout: <><path d="M12 21v-8C7 14 3.5 11 3 5.5c6 0 10 2 9 7.5Zm0 2c-.5-6 2.6-10 9.2-10-.7 5.5-3.7 9.7-9.2 10Z"/></>,
  leaf: <><path d="M4.7 18C-1 7 12.5 7.7 20.5 3c1.4 12.6-3.5 19-15.8 15Z"/><path d="M3 21 15 10"/></>,
  heart: <path d="M12 20 3.8 12a5.2 5.2 0 0 1 8.2-6 5.2 5.2 0 0 1 8.2 6Z"/>,
  note: <><path d="M5 3.5h10l4 4v13H5zM14.5 3.5v5H19M8.5 12h7M8.5 16h5"/></>,
  lock: <><rect x="5.5" y="10" width="13" height="10" rx="2"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14v2"/></>,
  check: <path d="m4.5 12 5 5 10-11"/>,
  trash: <><path d="M3.5 6h17M9 6V3.5h6V6M6 6l1 14h10l1-14M10 10v6m4-6v6"/></>,
}
export function Icon({name, size = 19, className = ''}: {name: string; size?: number; className?: string}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {paths[name]}
  </svg>
}
