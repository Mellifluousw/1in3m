/** Line-art scenes for the two modes. Drawn, not photographed: no licensed photos are bundled yet. */
export function SteppeArt() {
  return (
    <svg viewBox="0 0 600 340" className="h-full w-full" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky-m" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#17181c" />
          <stop offset="1" stopColor="#3a2618" />
        </linearGradient>
        <radialGradient id="sun-m" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#D78B55" stopOpacity=".9" />
          <stop offset="1" stopColor="#D78B55" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="340" fill="url(#sky-m)" />
      <circle cx="420" cy="214" r="90" fill="url(#sun-m)" />
      <circle cx="420" cy="214" r="22" fill="#D78B55" />
      <path d="M0 230 C90 200 160 190 250 214 S420 188 600 206 V340 H0Z" fill="#241a14" />
      <path d="M0 262 C110 236 230 250 330 240 S500 226 600 248 V340 H0Z" fill="#1b1612" />
      <path d="M0 296 C140 276 300 290 420 282 S560 276 600 284 V340 H0Z" fill="#131114" />
      {/* Ger silhouette */}
      <g transform="translate(150 252)" fill="#0f0f12">
        <path d="M0 26 V10 L26 0 L52 10 V26Z" />
        <rect x="22" y="14" width="8" height="12" fill="#D78B55" opacity=".75" />
      </g>
      <g stroke="#F3F0E9" strokeOpacity=".08">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1="0" x2="600" y1={300 + i * 5} y2={300 + i * 5} />
        ))}
      </g>
    </svg>
  )
}

export function GlobeArt() {
  const lats = [-60, -30, 0, 30, 60]
  const lons = [-75, -45, -15, 15, 45, 75]
  return (
    <svg viewBox="0 0 600 340" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="600" height="340" fill="#121318" />
      <g transform="translate(300 300)" fill="none" stroke="#F3F0E9">
        <circle r="230" strokeOpacity=".22" />
        {lats.map((l) => {
          const y = -230 * Math.sin((l * Math.PI) / 180)
          const rx = 230 * Math.cos((l * Math.PI) / 180)
          return <ellipse key={l} cx="0" cy={y} rx={rx} ry={rx * 0.12} strokeOpacity=".12" />
        })}
        {lons.map((l) => (
          <ellipse key={l} cx="0" cy="0" rx={Math.abs(230 * Math.sin((l * Math.PI) / 180))} ry="230" strokeOpacity=".1" />
        ))}
      </g>
      {[[210, 150], [372, 118], [455, 190], [160, 230], [300, 96], [520, 250]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#F3F0E9" fillOpacity=".55" />
      ))}
      <circle cx="372" cy="118" r="12" fill="none" stroke="#D78B55" strokeOpacity=".7" />
      <circle cx="372" cy="118" r="4" fill="#D78B55" />
    </svg>
  )
}
