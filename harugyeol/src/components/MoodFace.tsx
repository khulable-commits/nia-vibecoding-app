import type { Emotion } from '../lib/journal'
const pigments = {
  '기쁨': ['#f4d583', '#8c6b2b'], '평온': ['#b6cfaa', '#506d49'], '지침': ['#bccbd9', '#607589'],
  '불안': ['#cdbfe0', '#79678d'], '짜증': ['#eeb99e', '#a56c50'], '뿌듯함': ['#e6b4bc', '#976774'],
}
export function MoodFace({emotion, size = 34}: {emotion: Emotion; size?: number}) {
  const [fill, ink] = pigments[emotion]
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <path d="M35.5 20c.6 8.3-6.7 15.6-15.4 15.4C11.8 36 4.5 29.8 4.5 20 4 11.1 11 4.2 20 4.7c8-.4 15.5 6.3 15.5 15.3Z"
      fill={fill} stroke={ink} strokeWidth="1.1"/>
    <g fill="none" stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {emotion === '기쁨' && <><path d="M10.5 17.5q2.4-5 5 0m9 0q2.4-5 5 0M13.5 22q6.5 11 13 0Z"/></>}
      {emotion === '평온' && <><path d="M10.8 17.2q2.7 3.5 5.2 0m8 0q2.7 3.5 5.2 0M15.2 23.3q4.9 4.8 9.8-.1"/></>}
      {emotion === '지침' && <><path d="m11 17 5 1m8 0 5-1M11.5 19.5l3 .4m10.5 0 3-.4M17.4 25q2.6-2 5.2 0"/></>}
      {emotion === '불안' && <><path d="m11 15.5 4-1.5m10 0 4 1.5M13.5 18v2m13-2v2m-11 5q2-3 4 0t4 0"/></>}
      {emotion === '짜증' && <><path d="m10.6 15.4 5.5 2.2m7.9 0 5.4-2.3M13 19v1m14-1v1M16.3 25.2q3.7-4 7.4 0"/></>}
      {emotion === '뿌듯함' && <><path d="M11 17q2.5-3.8 5 0m8 0q2.4-3.8 5 0M15.2 22.6q4.8 5.2 9.6 0"/>
        <path d="m10.1 21.6-1 1.8m3.4-1.8-1 1.8m16.3-1.8-1 1.8m3.4-1.8-1 1.8" opacity=".5"/></>}
    </g>
  </svg>
}
