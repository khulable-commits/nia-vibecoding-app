import type { ReactNode } from 'react'

const shapes: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  layers: <><path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/></>,
  card: <><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M3 9h18M6.5 15.5h4"/></>,
  wallet: <><path d="M20 8V5a1.5 1.5 0 0 0-1.8-1.5L5 6A2.5 2.5 0 0 0 3 8.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H5.5"/><path d="M21 12h-5a2 2 0 0 0 0 4h5"/><circle cx="16" cy="14" r=".5"/></>,
  chart: <><path d="M3.5 3v17h17M7.5 15v-4M12.5 15V7M17.5 15v-6"/></>,
  pie: <><path d="M20.5 14A8.7 8.7 0 1 1 10 3.5V14zM14 2.5V10h7.5A9 9 0 0 0 14 2.5Z"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7 3v4M17 3v4M3 10h18M7 14h2M12 14h2"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></>,
  moon: <path d="M20.5 14a9 9 0 0 1-10.5-11A9.1 9.1 0 1 0 20.5 14Z"/>,
  video: <><rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="m10 9 5 3-5 3z"/></>,
  music: <><path d="M9 17V6l11-3v12M9 10l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></>,
  cloud: <path d="M6.5 18.5a5 5 0 0 1-1-9.9A6.2 6.2 0 0 1 17.6 8a5.3 5.3 0 0 1 .1 10.5z"/>,
  sparkles: <><path d="m10 3 1.9 6.2L18 11l-6.1 1.9L10 19l-1.9-6.1L2 11l6.1-1.8zM18 2l.9 3.1L22 6l-3.1.9L18 10l-.9-3.1L14 6l3.1-.9z"/></>,
  box: <><path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 5 9-5M12 12v9M7.5 5l9 4.5"/></>,
  news: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h4v4H7zM14 8h3M14 11h3M7 16h10"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  more: <g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></g>,
  chevron: <path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>,
  filter: <><path d="M3 6h18M6 12h12M9 18h6"/></>,
  sort: <><path d="M7 4v16m-3-3 3 3 3-3M13 6h8M13 11h6M13 16h4"/></>,
  x: <path d="m6 6 12 12M18 6 6 18"/>,
  trash: <><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  edit: <><path d="m4 15-1 6 6-1L21 8l-5-5zM13 6l5 5"/></>,
  shield: <><path d="m12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM8 11l3 3 5-6"/></>,
}

export function Icon({name, size = 18, ...rest}: {
  name: string; size?: number; className?: string; strokeWidth?: number
}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
    {shapes[name] || shapes.layers}
  </svg>
}
