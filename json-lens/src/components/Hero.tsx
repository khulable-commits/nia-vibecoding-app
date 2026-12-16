export default function Hero() {
  return <section className="hero" aria-labelledby="page-title">
    <div className="hero-copy">
      <span className="eyebrow"><i/> DEVELOPER TOOLKIT</span>
      <h1 id="page-title">JSON 포매터 <em>&</em> Diff 비교기</h1>
      <p>JSON을 정리하고, 두 데이터의 차이를 한눈에 확인하세요.</p>
    </div>
    <svg className="hero-art" viewBox="0 0 380 150" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sheet" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#f4f0ff"/></linearGradient>
        <linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e2d7ff"/><stop offset="1" stopColor="#c8b5fa"/></linearGradient>
        <filter id="float" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#79639f" floodOpacity=".12"/></filter>
      </defs>
      <g stroke="#c8bce9" strokeWidth="1" strokeDasharray="3 5"><path d="m83 69 49-27 51 26M234 118l49 21 45-21M279 54l39-20 36 13"/></g>
      <g fill="#a28bc9"><circle cx="83" cy="69" r="2"/><circle cx="354" cy="47" r="2"/><circle cx="328" cy="118" r="2"/></g>
      <g filter="url(#float)">
        <path d="M103 80 192 32q4-2 9 0l96 48q4 3 0 7l-90 50q-5 3-10 0l-94-48q-5-4 0-9Z" fill="#ded3f5" stroke="#b6a2dc"/>
        <path d="m104 76 88-47q5-3 10 0l94 47q6 3 0 6l-89 49q-5 3-10 0l-93-48q-7-4 0-7Z" fill="#e9e1fa" stroke="#b6a4df"/>
        <path d="m105 66 88-47q5-3 10 0l94 47q6 3 0 6l-90 49q-5 3-10 0l-92-48q-7-4 0-7Z" fill="#cec0ee" stroke="#b5a1df"/>
        <path d="m104 60 89-48q5-3 10 0l94 48q6 3 0 6l-90 49q-5 3-10 0l-93-48q-7-4 0-7Z" fill="url(#sheet)" stroke="#b6a2dd"/>
        <g transform="matrix(.92 .47 -.91 .49 197 16)">
          <path d="M0 14h104" stroke="#ddd5ec"/>
          <g fill="#c2afe2"><circle cx="7" cy="7" r="2"/><circle cx="14" cy="7" r="2"/><circle cx="21" cy="7" r="2"/></g>
          <g stroke="#b5a0d7" strokeWidth="4" strokeLinecap="round"><path d="M13 27h12"/><path d="M23 38h25" stroke="#9674c9"/><path d="M54 38h24" stroke="#b4d0c4"/><path d="M23 48h15"/><path d="M45 48h44" stroke="#bdabd9"/><path d="M23 58h32" stroke="#a6c7ba"/><path d="M63 58h14"/><path d="M23 69h16"/><path d="M46 69h19" stroke="#a6c7ba"/><path d="M13 81h12"/></g>
        </g>
      </g>
      <g transform="translate(275 18) rotate(13)" filter="url(#float)">
        <rect width="44" height="40" rx="9" fill="url(#chip)" stroke="#b29bd9"/>
        <path d="M16 11c-4-1-4 2-4 5 0 2-1 3-3 4 2 0 3 2 3 4 0 3 0 6 4 5m12-18c4-1 4 2 4 5 0 2 1 3 3 4-2 0-3 2-3 4 0 3 0 6-4 5" stroke="#7951aa" strokeWidth="2.4" strokeLinecap="round"/>
      </g>
      <g transform="translate(91 88) rotate(-11)" filter="url(#float)"><rect width="30" height="26" rx="7" fill="#d7ede2" stroke="#a7cbb8"/><path d="m9 13 4 4 8-9" stroke="#6a9e82" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></g>
      <g fill="#b79edb"><path d="M130 23c5 0 6-2 6-6 0 4 2 6 6 6-4 0-6 2-6 6 0-4-1-6-6-6Z"/><path d="M321 90c4 0 5-2 5-5 0 3 2 5 5 5-3 0-5 2-5 5 0-3-1-5-5-5Z"/></g>
    </svg>
  </section>
}
