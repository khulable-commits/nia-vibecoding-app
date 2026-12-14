import type { ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M7.5 3v4m9-4v4M4 10h16"/></>,
  clock: <><circle cx="12" cy="12" r="8.5"/><path d="M12 6.5v6l3.5 2"/></>,
  gift: <><rect x="3" y="8" width="18" height="4.5" rx="1"/><path d="M5 13v7h14v-7M12 8v12"/>
    <path d="M12 8H9c-5 0-5.5-6-1.5-5 2 .5 4.5 5 4.5 5Zm0 0h3c5 0 5.5-6 1.5-5C14.5 3.5 12 8 12 8Z"/></>,
  building: <><path d="M3 21h18M5 21V5l10-2v18m0-13h4v13M8 8h1m2-.7h1M8 12h1m2-.7h1M8 16h1m2-.7h1"/></>,
  trophy: <><path d="M7 3h10v5c0 7-10 7-10 0ZM7 5H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 1v5m-5 3h10l-1-3H8Z"/></>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  more: <g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></g>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
  filter: <path d="M3 6h18M6 12h12m-9 6h6"/>,
  sort: <><path d="M7 4v16m-4-4 4 4 4-4M13 6h8m-8 5h6m-6 5h4"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  edit: <><path d="m14.5 5.5 4 4m-14 10 1-5 11-11c2-2 6 2 4 4l-11 11ZM13 20h8"/></>,
  trash: <><path d="M3 6h18M9 6V3h6v3M5.5 6l1 15h11l1-15M10 10v7m4-7v7"/></>,
  check: <path d="m4.5 12 5 5 10-11"/>,
  megaphone: <><path d="M4 9h6l9-5v15l-9-5H4Zm2 5 2 6h3l-2-6M22 9v5"/></>,
  list: <><path d="M8 6h12M8 12h12M8 18h12"/><path d="M3 6h.1M3 12h.1M3 18h.1" strokeWidth="3"/></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  refresh: <><path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6"/></>,
  box: <><path d="m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7.5 4.5l9 5"/></>,
  'check-circle': <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
  alert: <><path d="m10.2 4-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.8-3l-8-14a2.1 2.1 0 0 0-3.6 0Z"/><path d="M12 9v4m0 3v.1"/></>,
}

export default function Icon({ name, size = 18, className = '' }: {
  name: string; size?: number; className?: string
}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    className={className} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {paths[name] || paths.calendar}
  </svg>
}
