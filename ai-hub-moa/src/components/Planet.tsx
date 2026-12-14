// Orthographic projection keeps the curved meridians on the visible side of the globe.
function meridian(latitude: number, longitude: number) {
  const a = longitude * Math.PI / 180
  const b = latitude * Math.PI / 180
  const x = Math.cos(b) * Math.sin(a)
  const y = Math.sin(b)
  const z = Math.cos(b) * Math.cos(a)
  const tilt = -0.22
  return [x * 74, -(y * Math.cos(tilt) - z * Math.sin(tilt)) * 74, y * Math.sin(tilt) + z * Math.cos(tilt)]
}
function curve(points: number[][]) {
  let drawing = false
  return points.map(([x,y,z]) => {
    if (z < 0) { drawing = false; return '' }
    const prefix = drawing ? 'L' : 'M'
    drawing = true
    return `${prefix}${x.toFixed(2)},${y.toFixed(2)}`
  }).join(' ')
}
const lines = [
  ...Array.from({length:20}, (_,i) => curve(Array.from({length:91}, (_,j) => meridian(-90+j*2, i*18)))),
  ...Array.from({length:12}, (_,i) => curve(Array.from({length:181}, (_,j) => meridian(-75+i*13, j*2)))),
]
function Star({x,y,r}:{x:number;y:number;r:number}) {
  return <path transform={`translate(${x} ${y}) scale(${r})`} d="M0-1 .19-.2 1 0 .19.19 0 1-.19.19-1 0-.19-.2z"/>
}
export function Planet() {
  return <svg className="orbital-art" viewBox="0 0 380 230" fill="none" role="img" aria-label="타원 궤도를 두른 보랏빛 행성 일러스트">
    <defs>
      <radialGradient id="world" cx=".23" cy=".2" r=".92"><stop stopColor="#f1e6ff"/><stop offset=".31" stopColor="#d5bcff"/><stop offset=".58" stopColor="#b08bec"/><stop offset=".78" stopColor="#8662be"/><stop offset=".96" stopColor="#604185"/><stop offset="1" stopColor="#b9a2d9"/></radialGradient>
      <radialGradient id="moon" cx=".26" cy=".19" r=".95"><stop stopColor="#e4d4ff"/><stop offset=".35" stopColor="#ae8ee7"/><stop offset=".8" stopColor="#6d4b9c"/><stop offset=".99" stopColor="#8c70bb"/></radialGradient>
      <linearGradient id="ring" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#9580b7"/><stop offset=".28" stopColor="#efdeff"/><stop offset=".55" stopColor="#806992"/><stop offset=".9" stopColor="#684f81"/><stop offset="1" stopColor="#e7d7fc"/></linearGradient>
      <pattern id="grain" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="#69478c" opacity=".23"/></pattern>
    </defs>
    <g stroke="#a28cb8" strokeWidth=".7" opacity=".7">
      <path d="M8 139h24m-12-12v24M328 57h13m-6.5-6.5v13M294 200h11m-5.5-5.5v11"/>
      <path d="M7 210 359 18M33 32l298 172" strokeDasharray="3 5"/>
    </g>
    <g transform="translate(195 118) rotate(-24)">
      <ellipse rx="156" ry="44" stroke="url(#ring)" strokeWidth="6"/>
      <ellipse rx="168" ry="50" stroke="#9076ae" strokeWidth=".9"/>
      <ellipse rx="128" ry="35" stroke="#7e639f" strokeWidth="1"/>
      <circle r="74" fill="url(#world)" stroke="#a38bbd" strokeWidth="1"/>
      <circle r="74" fill="url(#grain)"/>
      <g transform="rotate(13)" stroke="#816099" strokeWidth=".9" opacity=".63">{lines.map((d,i)=><path key={i} d={d}/>)}</g>
      <path d="M-156 0a156 44 0 0 0 312 0" stroke="url(#ring)" strokeWidth="6"/>
      <path d="M-156 0a156 44 0 0 0 312 0" stroke="#f4e3ff" strokeWidth="1.3"/>
      <path d="M-168 0a168 50 0 0 0 336 0M-128 0a128 35 0 0 0 256 0" stroke="#8f73a9" strokeWidth=".9"/>
    </g>
    <circle cx="66" cy="64" r="11.5" fill="url(#moon)"/>
    <circle cx="309" cy="173" r="6" fill="url(#moon)"/>
    <circle cx="339" cy="26" r="2" fill="#80629b"/>
    <g fill="#6d4c97"><Star x={282} y={26} r={12}/><Star x={58} y={158} r={7}/><Star x={353} y={110} r={6}/></g>
    <g fill="#f7f0ff"><Star x={103} y={30} r={6}/><Star x={256} y={199} r={9}/></g>
    <text x="37" y="210" fontFamily="monospace" letterSpacing="1.5" fontSize="7" fill="#7f6993">FIG. 01 — ORBIT SYSTEM</text>
  </svg>
}
