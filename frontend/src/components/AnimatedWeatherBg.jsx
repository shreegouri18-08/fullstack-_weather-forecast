export default function AnimatedWeatherBg({ variant = 'auth' }) {
  const rainDrops = [8, 16, 24, 33, 42, 51, 60, 69, 78, 86, 93];

  return (
    <div className={`weather-bg weather-bg-${variant}`} aria-hidden="true">
      <div className="weather-bg-orb weather-bg-orb-1" />
      <div className="weather-bg-orb weather-bg-orb-2" />
      <div className="weather-bg-sun">
        <span className="sun-rays" />
        <span className="sun-core" />
      </div>
      <div className="weather-cloud cloud-1" />
      <div className="weather-cloud cloud-2" />
      <div className="weather-cloud cloud-3" />
      <div className="weather-rain-layer">
        {rainDrops.map((left, idx) => (
          <span
            key={left}
            className="rain-streak"
            style={{
              left: `${left}%`,
              animationDelay: `${(idx * 0.27) % 1.8}s`,
              animationDuration: `${1.1 + (idx % 3) * 0.3}s`
            }}
          />
        ))}
      </div>
    </div>
  );
}
