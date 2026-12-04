export function convertTemp(tempC, unit = 'C') {
  if (typeof tempC !== 'number' || Number.isNaN(tempC)) return '--';
  if (unit === 'F') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}

export function formatTemp(tempC, unit = 'C') {
  const val = convertTemp(tempC, unit);
  return val === '--' ? '--' : `${val}°${unit}`;
}

export function convertWind(kmh, unit = 'kmh') {
  if (typeof kmh !== 'number' || Number.isNaN(kmh)) return '--';
  if (unit === 'mph') {
    return Math.round(kmh * 0.621371);
  }
  return Math.round(kmh);
}

export function formatWind(kmh, unit = 'kmh') {
  const val = convertWind(kmh, unit);
  return val === '--' ? '--' : `${val} ${unit === 'mph' ? 'mph' : 'km/h'}`;
}

export function formatTimeOnly(isoString) {
  if (!isoString) return '--';
  const timeMatch = String(isoString).match(/T(\d{2}:\d{2})/);
  if (timeMatch && !String(isoString).endsWith('Z')) {
    return timeMatch[1];
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDayLabel(dateString, index = 0) {
  if (!dateString) return '';
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export function getUvLabel(uv) {
  if (typeof uv !== 'number') return 'Low';
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very High';
  return 'Extreme';
}

export function getWindCompass(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return 'N/A';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export function getPasswordStrength(password = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const labels = ['Weak', 'Fair', 'Good', 'Strong'];
  return {
    score,
    label: password ? labels[Math.max(0, score - 1)] : ''
  };
}
