export default function WeatherIcon({ condition = 'Clear', icon = '01d', size = 64 }) {
  const normalized = (condition || '').toLowerCase();
  const isNight = String(icon || '').endsWith('n');

  if (normalized.includes('thunder')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="wx-icon wx-thunder" aria-hidden="true">
        <path
          d="M19 42h27a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-1 23z"
          fill="rgba(226, 232, 240, 0.95)"
        />
        <polygon points="33,38 25,50 32,50 28,60 40,46 33,46" fill="#fbbf24" className="wx-bolt" />
      </svg>
    );
  }

  if (normalized.includes('rain') || normalized.includes('drizzle')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="wx-icon wx-rain" aria-hidden="true">
        <path
          d="M18 39h28a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-2 23z"
          fill="rgba(241, 245, 249, 0.95)"
        />
        <line x1="23" y1="45" x2="20" y2="55" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" className="wx-drop d1" />
        <line x1="33" y1="45" x2="30" y2="55" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" className="wx-drop d2" />
        <line x1="43" y1="45" x2="40" y2="55" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" className="wx-drop d3" />
      </svg>
    );
  }

  if (normalized.includes('snow')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="wx-icon" aria-hidden="true">
        <path
          d="M18 38h28a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-2 23z"
          fill="rgba(241, 245, 249, 0.95)"
        />
        <circle cx="24" cy="48" r="2.6" fill="#e0f2fe" className="wx-drop d1" />
        <circle cx="34" cy="51" r="2.6" fill="#e0f2fe" className="wx-drop d2" />
        <circle cx="43" cy="47" r="2.6" fill="#e0f2fe" className="wx-drop d3" />
      </svg>
    );
  }

  if (normalized.includes('cloud') || normalized.includes('fog') || normalized.includes('mist')) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="wx-icon wx-cloudy" aria-hidden="true">
        {!isNight && (
          <circle cx="23" cy="24" r="9" fill="#fbbf24" className="wx-sun-pulse" />
        )}
        <path
          d="M20 45h26a10 10 0 0 0 1-20 13 13 0 0 0-25-2 11 11 0 0 0-2 22z"
          fill="rgba(248, 250, 252, 0.95)"
        />
      </svg>
    );
  }

  if (isNight) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="wx-icon" aria-hidden="true">
        <path
          d="M38 14a16 16 0 1 0 14 23 13 13 0 0 1-14-23z"
          fill="#fde68a"
        />
        <circle cx="48" cy="18" r="2" fill="#fef3c7" />
        <circle cx="18" cy="20" r="1.5" fill="#fef3c7" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="wx-icon wx-sunny" aria-hidden="true">
      <g className="wx-sun-spin">
        <line x1="32" y1="6" x2="32" y2="13" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="32" y1="51" x2="32" y2="58" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="6" y1="32" x2="13" y2="32" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="51" y1="32" x2="58" y2="32" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="14" y1="14" x2="19" y2="19" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="45" y1="45" x2="50" y2="50" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="50" y1="14" x2="45" y2="19" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="19" y1="45" x2="14" y2="50" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="32" cy="32" r="13" fill="#facc15" className="wx-sun-pulse" />
    </svg>
  );
}
