import { useId } from 'react'

/** An original axonometric drawing of three subscription cards. */
export function CardIllustration() {
  const id = useId().replace(/:/g, '')
  const frame = 'M12 0H199Q211 0 211 12V109Q211 121 199 121H12Q0 121 0 109V12Q0 0 12 0Z'
  return <svg className="card-illustration" viewBox="0 0 470 210" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}face`} x1="0" y1="121" x2="150" y2="-30" gradientUnits="userSpaceOnUse">
        <stop stopColor="#6a9cf5"/><stop offset=".55" stopColor="#427ce1"/><stop offset="1" stopColor="#376cce"/>
      </linearGradient>
      <linearGradient id={`${id}pale`}><stop stopColor="#bed6fc"/><stop offset="1" stopColor="#dce9ff"/></linearGradient>
      <pattern id={`${id}hatch`} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 4 4 0" stroke="#a6c3f0" strokeWidth="1"/>
      </pattern>
    </defs>
    <g stroke="#8aaee0" strokeWidth=".75" opacity=".7" strokeDasharray="3 4">
      <path d="m34 105 192 94 219-111M65 166 351 24M95 23l312 151M123 66v81M295 11v76M398 61v83"/>
      <path d="M58 90v61m-5-61h11m-11 61h11M90 176l92 44"/>
    </g>
    <g fill="#7593bd" fontFamily="monospace" fontSize="7" letterSpacing="1.3">
      <text x="41" y="124" transform="rotate(-90 41 124)">32.0</text>
      <text x="373" y="147">Z—03</text><text x="83" y="44">A</text>
    </g>
    <g transform="matrix(.86 -.405 .78 .405 105 146)">
      <path d={frame} fill="#8baee4" transform="translate(-7 8)" stroke="#749cdb" strokeWidth="1.4"/>
      <path d={frame} fill={`url(#${id}pale)`} stroke="#7da4df" strokeWidth="1.4"/>
      <path d="M4 28h203v17H4z" fill="#8cb2ec"/>
      <path d="M18 96h74M18 101h57M158 100h35" stroke="#91b3e4" strokeWidth="2"/>
    </g>
    <g transform="matrix(.86 -.405 .78 .405 105 125)">
      <path d={frame} fill="#a7c5f2" transform="translate(-6 7)" stroke="#739de0" strokeWidth="1.3"/>
      <path d={frame} fill="#f4f8ff" stroke="#92afdc" strokeWidth="1.4"/>
      <path d="M14 11h183v99H14z" fill={`url(#${id}hatch)`} opacity=".45"/>
      <path d="M15 84h103v7H15zM15 98h77v3H15z" fill="#acc6ed"/>
      <circle cx="176" cy="95" r="10" stroke="#8cace0" strokeWidth="2"/>
    </g>
    <g transform="matrix(.86 -.405 .78 .405 105 98)">
      <path d={frame} fill="#285baf" transform="translate(-6.7 7.5)" stroke="#285baf" strokeWidth="1.8"/>
      <path d={frame} fill={`url(#${id}face)`} stroke="#467bcf" strokeWidth="1.5"/>
      <path d="M12 2h187q10 0 10 11" stroke="#a7c8ff" strokeWidth="1.2"/>
      <path d="M123 0 67 121M150 0 94 121M177 0l-56 121M204 0l-56 121" stroke="#92b9f9" opacity=".17"/>
      <text x="16" y="22" fill="#eef6ff" fontFamily="Arial, sans-serif" fontSize="10" fontWeight="bold" letterSpacing="2">SUBWATCH</text>
      <rect x="17" y="39" width="35" height="24" rx="4" fill="#d5e8ff" stroke="#b6d5fb"/>
      <g stroke="#759bcb" strokeWidth="1.3"><path d="M27 39v8h14v-8M27 63v-8h14v8M17 47h10v8H17M52 47H41v8h11"/></g>
      <g stroke="#e7f1ff" strokeWidth="1.7"><path d="M62 46q5 5 0 10M66 43q8 8 0 16M70 40q11 11 0 22"/></g>
      <g fill="#deebff"><rect x="17" y="84" width="30" height="3.5" rx="1.7"/><rect x="57" y="84" width="30" height="3.5" rx="1.7"/><rect x="97" y="84" width="30" height="3.5" rx="1.7"/></g>
      <path d="M17 101h46M70 101h16" stroke="#bcd7ff" strokeWidth="3"/>
      <circle cx="171" cy="91" r="12" fill="#bfdaff" opacity=".9"/><circle cx="186" cy="91" r="12" fill="#a5c7f5" opacity=".8"/>
    </g>
    <g stroke="#80a1cf" strokeWidth="1"><path d="M87 57h7m-3.5-3.5v7M394 108h7m-3.5-3.5v7M235 188h7m-3.5-3.5v7"/></g>
  </svg>
}
