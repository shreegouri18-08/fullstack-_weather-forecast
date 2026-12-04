const axios = require('axios');

const WMO_CODES = {
  0: { condition: 'Clear', description: 'Clear sky', dayIcon: '01d', nightIcon: '01n' },
  1: { condition: 'Clear', description: 'Mainly clear', dayIcon: '01d', nightIcon: '01n' },
  2: { condition: 'Clouds', description: 'Partly cloudy', dayIcon: '02d', nightIcon: '02n' },
  3: { condition: 'Clouds', description: 'Overcast clouds', dayIcon: '04d', nightIcon: '04n' },
  45: { condition: 'Fog', description: 'Foggy conditions', dayIcon: '50d', nightIcon: '50n' },
  48: { condition: 'Fog', description: 'Depositing rime fog', dayIcon: '50d', nightIcon: '50n' },
  51: { condition: 'Drizzle', description: 'Light drizzle', dayIcon: '09d', nightIcon: '09n' },
  53: { condition: 'Drizzle', description: 'Moderate drizzle', dayIcon: '09d', nightIcon: '09n' },
  55: { condition: 'Drizzle', description: 'Dense drizzle', dayIcon: '09d', nightIcon: '09n' },
  56: { condition: 'Drizzle', description: 'Light freezing drizzle', dayIcon: '09d', nightIcon: '09n' },
  57: { condition: 'Drizzle', description: 'Dense freezing drizzle', dayIcon: '09d', nightIcon: '09n' },
  61: { condition: 'Rain', description: 'Slight rain', dayIcon: '10d', nightIcon: '10n' },
  63: { condition: 'Rain', description: 'Moderate rain', dayIcon: '10d', nightIcon: '10n' },
  65: { condition: 'Rain', description: 'Heavy rain', dayIcon: '10d', nightIcon: '10n' },
  66: { condition: 'Rain', description: 'Light freezing rain', dayIcon: '13d', nightIcon: '13n' },
  67: { condition: 'Rain', description: 'Heavy freezing rain', dayIcon: '13d', nightIcon: '13n' },
  71: { condition: 'Snow', description: 'Slight snow fall', dayIcon: '13d', nightIcon: '13n' },
  73: { condition: 'Snow', description: 'Moderate snow fall', dayIcon: '13d', nightIcon: '13n' },
  75: { condition: 'Snow', description: 'Heavy snow fall', dayIcon: '13d', nightIcon: '13n' },
  77: { condition: 'Snow', description: 'Snow grains', dayIcon: '13d', nightIcon: '13n' },
  80: { condition: 'Rain', description: 'Slight rain showers', dayIcon: '09d', nightIcon: '09n' },
  81: { condition: 'Rain', description: 'Moderate rain showers', dayIcon: '09d', nightIcon: '09n' },
  82: { condition: 'Rain', description: 'Violent rain showers', dayIcon: '09d', nightIcon: '09n' },
  85: { condition: 'Snow', description: 'Slight snow showers', dayIcon: '13d', nightIcon: '13n' },
  86: { condition: 'Snow', description: 'Heavy snow showers', dayIcon: '13d', nightIcon: '13n' },
  95: { condition: 'Thunderstorm', description: 'Thunderstorm', dayIcon: '11d', nightIcon: '11n' },
  96: { condition: 'Thunderstorm', description: 'Thunderstorm with slight hail', dayIcon: '11d', nightIcon: '11n' },
  99: { condition: 'Thunderstorm', description: 'Thunderstorm with heavy hail', dayIcon: '11d', nightIcon: '11n' }
};

const mapWmoCode = (code, isDay = 1) => {
  const entry = WMO_CODES[code] || { condition: 'Clouds', description: 'Cloudy', dayIcon: '03d', nightIcon: '03n' };
  return {
    condition: entry.condition,
    description: entry.description,
    icon: isDay ? entry.dayIcon : entry.nightIcon
  };
};

const searchCities = async (query, count = 6) => {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const { data } = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
    params: { name: trimmed, count, language: 'en', format: 'json' },
    timeout: 8000
  });

  return (data.results || []).map((item) => ({
    id: item.id,
    city: item.name,
    admin1: item.admin1 || '',
    country: item.country || item.country_code || '',
    countryCode: item.country_code || '',
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone || 'auto'
  }));
};

const reverseGeocode = async (latitude, longitude) => {
  try {
    const { data } = await axios.get('https://api.bigdatacloud.net/data/reverse-geocode-client', {
      params: { latitude, longitude, localityLanguage: 'en' },
      timeout: 6000
    });
    return {
      city: data.city || data.locality || data.principalSubdivision || 'Current Location',
      admin1: data.principalSubdivision || '',
      country: data.countryName || data.countryCode || '',
      countryCode: data.countryCode || '',
      latitude,
      longitude,
      timezone: 'auto'
    };
  } catch {
    return {
      city: `Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`,
      admin1: '',
      country: '',
      countryCode: '',
      latitude,
      longitude,
      timezone: 'auto'
    };
  }
};

const buildWeatherAlerts = ({ current, next24Hours, forecast7Day }) => {
  const alerts = [];
  const maxRainNext24 = Math.max(0, ...next24Hours.map((h) => h.rainProbability || 0));
  const maxWindNext24 = Math.max(current.windSpeed || 0, ...next24Hours.map((h) => h.windSpeed || 0));
  const maxUv = Math.max(current.uvIndex || 0, forecast7Day[0]?.uvIndexMax || 0);
  const hasThunderstorm =
    current.condition === 'Thunderstorm' || next24Hours.some((h) => h.condition === 'Thunderstorm');

  if (hasThunderstorm) {
    alerts.push({
      id: 'thunderstorm-advisory',
      severity: 'high',
      title: 'Thunderstorm Activity Expected',
      message: 'API forecast indicates thunderstorm conditions within the next 24 hours. Stay indoors during lightning.',
      source: 'API Forecast Threshold Alert'
    });
  }

  if (maxRainNext24 >= 60) {
    alerts.push({
      id: 'rain-advisory',
      severity: maxRainNext24 >= 80 ? 'high' : 'medium',
      title: `High Rain Probability (${maxRainNext24}%)`,
      message: `Up to ${maxRainNext24}% chance of rainfall in the next 24 hours. Carry an umbrella or raincoat.`,
      source: 'API Forecast Threshold Alert'
    });
  }

  if (maxUv >= 8) {
    alerts.push({
      id: 'uv-advisory',
      severity: maxUv >= 11 ? 'high' : 'medium',
      title: `High UV Index (${maxUv.toFixed(1)})`,
      message: 'Peak UV radiation reaches high levels today. Use SPF 30+ sunscreen and limit midday sun exposure.',
      source: 'API Forecast Threshold Alert'
    });
  }

  if (maxWindNext24 >= 40) {
    alerts.push({
      id: 'wind-advisory',
      severity: 'medium',
      title: `Strong Wind Advisory (${Math.round(maxWindNext24)} km/h)`,
      message: `Gusts/sustained winds projected up to ${Math.round(maxWindNext24)} km/h over the next 24 hours.`,
      source: 'API Forecast Threshold Alert'
    });
  }

  if (current.temperature >= 38) {
    alerts.push({
      id: 'heat-advisory',
      severity: 'high',
      title: `Extreme Heat (${current.temperature}°C)`,
      message: 'High ambient temperature detected. Stay hydrated and avoid strenuous outdoor activity at peak afternoon.',
      source: 'API Forecast Threshold Alert'
    });
  } else if (current.temperature <= 5) {
    alerts.push({
      id: 'cold-advisory',
      severity: 'medium',
      title: `Cold Weather Advisory (${current.temperature}°C)`,
      message: 'Low temperatures expected. Dress in warm layers.',
      source: 'API Forecast Threshold Alert'
    });
  }

  if (typeof current.visibility === 'number' && current.visibility <= 2) {
    alerts.push({
      id: 'visibility-advisory',
      severity: 'medium',
      title: `Low Visibility (${current.visibility} km)`,
      message: 'Reduced visibility due to mist, fog, or heavy precipitation. Drive carefully.',
      source: 'API Forecast Threshold Alert'
    });
  }

  return alerts;
};

const fetchOpenWeatherCurrent = async (location) => {
  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) return null;

  const baseUrl = process.env.WEATHER_API_URL || 'https://api.openweathermap.org/data/2.5';
  const { data } = await axios.get(`${baseUrl}/weather`, {
    params: {
      lat: location.latitude,
      lon: location.longitude,
      appid: apiKey,
      units: 'metric'
    },
    timeout: 8000
  });

  return {
    city: data.name || location.city,
    country: data.sys?.country || location.country,
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    pressure: data.main.pressure,
    visibility: typeof data.visibility === 'number' ? Number((data.visibility / 1000).toFixed(1)) : null,
    windSpeed: Math.round((data.wind?.speed || 0) * 3.6),
    windDirection: data.wind?.deg ?? null,
    condition: data.weather?.[0]?.main || 'Clear',
    description: data.weather?.[0]?.description || 'Clear sky',
    icon: data.weather?.[0]?.icon || '01d',
    sunrise: data.sys?.sunrise ? new Date(data.sys.sunrise * 1000).toISOString() : null,
    sunset: data.sys?.sunset ? new Date(data.sys.sunset * 1000).toISOString() : null
  };
};

const fetchCompleteWeather = async ({ city, lat, lon }) => {
  let location;

  if (typeof lat === 'number' && typeof lon === 'number' && !Number.isNaN(lat) && !Number.isNaN(lon)) {
    location = await reverseGeocode(lat, lon);
  } else {
    const matches = await searchCities(city, 1);
    if (!matches.length) {
      throw Object.assign(new Error('City not found. Please check the spelling and try again.'), { status: 404 });
    }
    location = matches[0];
  }

  const [meteoResult, openWeatherResult] = await Promise.allSettled([
    axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude: location.latitude,
        longitude: location.longitude,
        current: [
          'temperature_2m',
          'relative_humidity_2m',
          'apparent_temperature',
          'is_day',
          'precipitation',
          'weather_code',
          'cloud_cover',
          'surface_pressure',
          'wind_speed_10m',
          'wind_direction_10m'
        ].join(','),
        hourly: [
          'temperature_2m',
          'relative_humidity_2m',
          'precipitation_probability',
          'precipitation',
          'weather_code',
          'wind_speed_10m',
          'uv_index',
          'visibility',
          'is_day'
        ].join(','),
        daily: [
          'weather_code',
          'temperature_2m_max',
          'temperature_2m_min',
          'sunrise',
          'sunset',
          'uv_index_max',
          'precipitation_probability_max',
          'wind_speed_10m_max',
          'relative_humidity_2m_mean'
        ].join(','),
        forecast_days: 7,
        timezone: 'auto'
      },
      timeout: 10000
    }),
    fetchOpenWeatherCurrent(location)
  ]);

  if (meteoResult.status !== 'fulfilled') {
    throw Object.assign(new Error('Weather forecast API is temporarily unavailable'), { status: 503 });
  }

  const meteo = meteoResult.value.data;
  const owm = openWeatherResult.status === 'fulfilled' ? openWeatherResult.value : null;

  const currentWmo = mapWmoCode(meteo.current.weather_code, meteo.current.is_day);
  const currentTimeStr = meteo.current.time;
  const currentDatePrefix = currentTimeStr.slice(0, 10);

  const hourlyTimes = meteo.hourly.time || [];
  let startHourIndex = hourlyTimes.findIndex((t) => t >= currentTimeStr.slice(0, 13));
  if (startHourIndex < 0) startHourIndex = 0;

  const mapHour = (idx) => {
    const wmo = mapWmoCode(meteo.hourly.weather_code[idx], meteo.hourly.is_day?.[idx] ?? 1);
    const visMeters = meteo.hourly.visibility?.[idx];
    return {
      time: hourlyTimes[idx],
      hourLabel: hourlyTimes[idx].slice(11, 16),
      temperature: Math.round(meteo.hourly.temperature_2m[idx]),
      humidity: meteo.hourly.relative_humidity_2m[idx],
      rainProbability: meteo.hourly.precipitation_probability?.[idx] ?? 0,
      precipitationMm: meteo.hourly.precipitation?.[idx] ?? 0,
      windSpeed: Math.round(meteo.hourly.wind_speed_10m[idx]),
      uvIndex: Number((meteo.hourly.uv_index?.[idx] ?? 0).toFixed(1)),
      visibility: typeof visMeters === 'number' ? Number((visMeters / 1000).toFixed(1)) : null,
      condition: wmo.condition,
      description: wmo.description,
      icon: wmo.icon
    };
  };

  const todayHourly = [];
  for (let i = 0; i < hourlyTimes.length; i += 1) {
    if (hourlyTimes[i].startsWith(currentDatePrefix)) {
      todayHourly.push(mapHour(i));
    }
  }

  const next24Hours = [];
  for (let i = startHourIndex; i < Math.min(startHourIndex + 24, hourlyTimes.length); i += 1) {
    next24Hours.push(mapHour(i));
  }

  const dailyTimes = meteo.daily.time || [];
  const forecast7Day = dailyTimes.map((dateStr, idx) => {
    const wmo = mapWmoCode(meteo.daily.weather_code[idx], 1);
    return {
      date: dateStr,
      tempMax: Math.round(meteo.daily.temperature_2m_max[idx]),
      tempMin: Math.round(meteo.daily.temperature_2m_min[idx]),
      rainProbability: meteo.daily.precipitation_probability_max?.[idx] ?? 0,
      windSpeedMax: Math.round(meteo.daily.wind_speed_10m_max[idx]),
      humidity: Math.round(meteo.daily.relative_humidity_2m_mean?.[idx] ?? meteo.current.relative_humidity_2m),
      uvIndexMax: Number((meteo.daily.uv_index_max?.[idx] ?? 0).toFixed(1)),
      sunrise: meteo.daily.sunrise?.[idx] || null,
      sunset: meteo.daily.sunset?.[idx] || null,
      condition: wmo.condition,
      description: wmo.description,
      icon: wmo.icon
    };
  });

  const currentVisibility =
    owm?.visibility ??
    next24Hours[0]?.visibility ??
    10;
  const currentUv = next24Hours[0]?.uvIndex ?? forecast7Day[0]?.uvIndexMax ?? 0;

  const current = {
    city: owm?.city || location.city,
    admin1: location.admin1 || '',
    country: owm?.country || location.country,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: meteo.timezone || location.timezone,
    observedAt: meteo.current.time,
    temperature: owm?.temperature ?? Math.round(meteo.current.temperature_2m),
    feelsLike: owm?.feelsLike ?? Math.round(meteo.current.apparent_temperature),
    humidity: owm?.humidity ?? meteo.current.relative_humidity_2m,
    windSpeed: owm?.windSpeed ?? Math.round(meteo.current.wind_speed_10m),
    windDirection: owm?.windDirection ?? meteo.current.wind_direction_10m,
    pressure: owm?.pressure ?? Math.round(meteo.current.surface_pressure),
    visibility: currentVisibility,
    uvIndex: currentUv,
    cloudCover: meteo.current.cloud_cover ?? 0,
    isDay: Boolean(meteo.current.is_day),
    sunrise: owm?.sunrise || forecast7Day[0]?.sunrise || null,
    sunset: owm?.sunset || forecast7Day[0]?.sunset || null,
    condition: owm?.condition || currentWmo.condition,
    description: owm?.description || currentWmo.description,
    icon: owm?.icon || currentWmo.icon,
    rainProbability: next24Hours[0]?.rainProbability ?? forecast7Day[0]?.rainProbability ?? 0
  };

  const alerts = buildWeatherAlerts({ current, next24Hours, forecast7Day });

  return {
    ...current,
    demo: false,
    current,
    todayHourly,
    next24Hours,
    forecast5Day: forecast7Day.slice(0, 5),
    forecast7Day,
    alerts,
    metadata: {
      source: owm ? 'OpenWeatherMap API + Open-Meteo Forecast API' : 'Open-Meteo Meteorological Forecast API',
      isSimulated: false,
      predictionMethod: 'Numerical Weather Prediction (Live Meteorological API — not AI-generated)'
    }
  };
};

module.exports = {
  searchCities,
  reverseGeocode,
  fetchCompleteWeather
};
