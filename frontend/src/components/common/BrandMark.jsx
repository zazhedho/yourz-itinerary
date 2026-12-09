// The Yourz Itinerary mark: a smiling location pin. No background so it sits on teal or paper.
const BrandMark = ({ size = 24, className }) => (
  <svg aria-hidden="true" className={className} focusable="false" height={size} viewBox="0 0 64 64" width={size} xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="33" cy="53" rx="9.5" ry="2.4" fill="#0a403c"/>
      <g transform="rotate(-7 33 52)">
        <path d="M33 51C33 51 15.5 37 15.5 26.5a17.5 17.5 0 0 1 35 0C50.5 37 33 51 33 51Z" fill="#f08a75"/>
        <path d="M22 17.5c2.2-2.6 5.2-4 8.6-4.3" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="2.6" strokeLinecap="round"/>
        <circle cx="26.2" cy="27" r="3.3" fill="#1d2f5a"/><circle cx="39.8" cy="27" r="3.3" fill="#1d2f5a"/>
        <circle cx="27.1" cy="25.9" r="1" fill="#fff"/><circle cx="40.7" cy="25.9" r="1" fill="#fff"/>
        <path d="M28 33.2q5 4.6 10 0" fill="none" stroke="#1d2f5a" strokeWidth="2.7" strokeLinecap="round"/>
        <circle cx="21.6" cy="32" r="2.6" fill="#e5614a" fillOpacity=".7"/><circle cx="44.4" cy="32" r="2.6" fill="#e5614a" fillOpacity=".7"/>
      </g>
      <path d="M52.5 9.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#ffe66d"/>
  </svg>
)

export default BrandMark
