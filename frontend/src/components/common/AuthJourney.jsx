const PATH = 'M24 112 C 96 8, 160 150, 238 84 S 392 4, 496 66'
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Decorative route: ink trail draws itself behind a paper plane that flies the path.
const AuthJourney = () => {
  const still = reduced()
  return (
    <svg className="auth-journey" viewBox="0 0 520 150" aria-hidden="true" focusable="false">
      <path className="auth-journey-track" d={PATH} />
      <path className="auth-journey-trail" d={PATH} pathLength="1">
        {!still && <animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;.9;.97;1" dur="9s" repeatCount="indefinite" />}
      </path>
      <circle className="auth-journey-start" cx="24" cy="112" r="7" />
      <g className="auth-journey-pin" transform="translate(238 84)"><path d="M0 -4 C-9 -4 -9 -22 0 -22 C9 -22 9 -4 0 -4Z" /><circle cy="-14" r="3" /></g>
      <g className="auth-journey-pin auth-journey-pin--end" transform="translate(496 66)"><circle className="auth-journey-ring" r="12" /><path d="M0 -4 C-11 -4 -11 -28 0 -28 C11 -28 11 -4 0 -4Z" /><circle cy="-18" r="3.5" /></g>
      <g className="auth-journey-plane" transform={still ? 'translate(496 66)' : undefined}>
        <path d="M14 0 L-12 -10 L-6 0 L-12 10 Z" />
        {!still && <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;1;0" keyTimes="0;.9;.97;1" calcMode="linear"><mpath href="#auth-journey-path" /></animateMotion>}
      </g>
      <path id="auth-journey-path" d={PATH} fill="none" />
    </svg>
  )
}

export default AuthJourney
