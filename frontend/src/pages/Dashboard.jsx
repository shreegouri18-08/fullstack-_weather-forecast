import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Clock,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Gauge,
  GitCompare,
  Heart,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Search,
  Settings as SettingsIcon,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Trash2,
  User as UserIcon,
  Wind,
  X
} from 'lucide-react';
import api from '../services/api';
import WeatherIcon from '../components/WeatherIcon.jsx';
import WeatherMapPanel from '../components/WeatherMapPanel.jsx';
import {
  CityComparisonChart,
  DailyForecastChart,
  HourlyForecastChart,
  HourlyWindHumidityChart
} from '../components/ForecastCharts.jsx';
import {
  formatDayLabel,
  formatTemp,
  formatTimeOnly,
  formatWind,
  getUvLabel,
  getWindCompass
} from '../utils/weatherUtils';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'current', label: 'Current Weather', icon: Thermometer },
  { id: 'hourly', label: 'Hourly Forecast', icon: Clock },
  { id: 'daily', label: '7-Day Forecast', icon: CalendarDays },
  { id: 'search', label: 'Search City', icon: Search },
  { id: 'favourites', label: 'Favourite Cities', icon: Heart },
  { id: 'alerts', label: 'Weather Alerts', icon: AlertTriangle },
  { id: 'map', label: 'Weather Map', icon: MapIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'profile', label: 'My Profile', icon: UserIcon }
];

export default function Dashboard({ user, onUserUpdate }) {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [prefs, setPrefs] = useState(() => ({
    tempUnit: user.preferences?.tempUnit || localStorage.getItem('wx_tempUnit') || 'C',
    windUnit: user.preferences?.windUnit || localStorage.getItem('wx_windUnit') || 'kmh',
    theme: user.preferences?.theme || localStorage.getItem('wx_theme') || 'light',
    rainNotifications: user.preferences?.rainNotifications ?? true,
    rainThreshold: user.preferences?.rainThreshold ?? 50,
    defaultCity: user.preferences?.defaultCity || 'Pune'
  }));

  const [cityQuery, setCityQuery] = useState(user.preferences?.defaultCity || 'Pune');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [weather, setWeather] = useState(null);
  const [history, setHistory] = useState([]);
  const [savedCities, setSavedCities] = useState([]);
  const [savedWeather, setSavedWeather] = useState([]);

  const [hourlyMode, setHourlyMode] = useState('next24');
  const [dailyMode, setDailyMode] = useState('7day');

  const [compareInput, setCompareInput] = useState('Pune, Mumbai, Delhi');
  const [compareResults, setCompareResults] = useState([]);
  const [compareErrors, setCompareErrors] = useState([]);
  const [compareLoading, setCompareLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName || '',
    mobile: user.mobile || ''
  });
  const [profileSaving, setProfileSaving] = useState(false);

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [rainNoticeBanner, setRainNoticeBanner] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    localStorage.setItem('wx_theme', prefs.theme);
    localStorage.setItem('wx_tempUnit', prefs.tempUnit);
    localStorage.setItem('wx_windUnit', prefs.windUnit);
  }, [prefs.theme, prefs.tempUnit, prefs.windUnit]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  const loadCollections = useCallback(async () => {
    try {
      const [historyRes, savedRes] = await Promise.all([
        api.get('/weather/history'),
        api.get('/weather/saved-cities')
      ]);
      setHistory(historyRes.data);
      setSavedCities(savedRes.data);
    } catch (error) {
      if (error.response?.status === 401) {
        await logout();
      }
    }
  }, [logout]);

  const loadSavedCitiesWeather = useCallback(async () => {
    try {
      const { data } = await api.get('/weather/saved-cities/weather');
      setSavedWeather(data);
    } catch {
      // ignore transient error
    }
  }, []);

  const checkRainNotifications = useCallback(
    (wxData) => {
      if (!prefs.rainNotifications || !wxData?.next24Hours) {
        setRainNoticeBanner('');
        return;
      }
      const peakRain = wxData.next24Hours.reduce(
        (max, item) => (item.rainProbability > max.prob ? { prob: item.rainProbability, time: item.hourLabel } : max),
        { prob: 0, time: '' }
      );
      if (peakRain.prob >= prefs.rainThreshold) {
        const text = `Rain alert for ${wxData.city}: ${peakRain.prob}% chance expected around ${peakRain.time}.`;
        setRainNoticeBanner(text);
        if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
          try {
            new window.Notification('Weather Forecast Rain Alert', { body: text });
          } catch {
            // ignore notification errors in restricted contexts
          }
        }
      } else {
        setRainNoticeBanner('');
      }
    },
    [prefs.rainNotifications, prefs.rainThreshold]
  );

  const fetchWeatherByCity = useCallback(
    async (targetCity, record = true) => {
      const trimmed = (targetCity || '').trim();
      if (!trimmed) return;

      setLoading(true);
      setErrorMessage('');
      setStatusMessage(`Fetching live meteorological forecast for ${trimmed}...`);
      setShowSuggestions(false);

      try {
        const { data } = await api.get('/weather/search', {
          params: { city: trimmed, record: record ? 'true' : 'false' }
        });
        setWeather(data);
        setCityQuery(data.city);
        setStatusMessage(`Live forecast updated for ${data.city}, ${data.country}`);
        checkRainNotifications(data);
        if (record) loadCollections();
      } catch (error) {
        if (error.response?.status === 401) {
          await logout();
        } else {
          setErrorMessage(error.response?.data?.message || 'Unable to load weather data.');
          setStatusMessage('');
        }
      } finally {
        setLoading(false);
      }
    },
    [checkRainNotifications, loadCollections, logout]
  );

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMessage('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setStatusMessage('Detecting your GPS location...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const { data } = await api.get('/weather/search', {
            params: { lat: latitude, lon: longitude }
          });
          setWeather(data);
          setCityQuery(data.city);
          setStatusMessage(`GPS weather loaded for ${data.city}`);
          checkRainNotifications(data);
          loadCollections();
        } catch (error) {
          setErrorMessage(error.response?.data?.message || 'Unable to load weather for your GPS coordinates.');
          setStatusMessage('');
        } finally {
          setLoading(false);
        }
      },
      (geoError) => {
        setLoading(false);
        setStatusMessage('');
        setErrorMessage(
          geoError.code === 1
            ? 'Location permission denied. Please allow GPS access or search by city name.'
            : 'Unable to detect your current location.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    loadCollections();
    fetchWeatherByCity(prefs.defaultCity || 'Pune', false);
  }, []);

  useEffect(() => {
    if (activeTab === 'favourites') {
      loadSavedCitiesWeather();
    }
  }, [activeTab, loadSavedCitiesWeather]);

  useEffect(() => {
    const trimmed = cityQuery.trim();
    if (trimmed.length < 2 || !showSuggestions) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/weather/autocomplete', { params: { q: trimmed } });
        setSuggestions(data);
      } catch {
        setSuggestions([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [cityQuery, showSuggestions]);

  const persistPreferences = async (nextPrefs) => {
    setPrefs(nextPrefs);
    try {
      const { data } = await api.put('/auth/profile', { preferences: nextPrefs });
      onUserUpdate?.(data.user);
      setStatusMessage('Preferences saved.');
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Unable to save preferences.');
    }
  };

  const handleSaveCity = async () => {
    if (!weather) return;
    setErrorMessage('');
    try {
      await api.post('/weather/saved-cities', {
        city: weather.city,
        country: weather.country,
        admin1: weather.admin1,
        latitude: weather.latitude,
        longitude: weather.longitude
      });
      setStatusMessage(`${weather.city} added to Favourite Cities.`);
      loadCollections();
      if (activeTab === 'favourites') loadSavedCitiesWeather();
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Unable to save city');
    }
  };

  const handleDeleteSavedCity = async (id) => {
    try {
      await api.delete(`/weather/saved-cities/${id}`);
      loadCollections();
      loadSavedCitiesWeather();
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Unable to remove saved city');
    }
  };

  const handleCompareCities = async (event) => {
    event?.preventDefault();
    setCompareLoading(true);
    setErrorMessage('');
    try {
      const { data } = await api.get('/weather/compare', { params: { cities: compareInput } });
      setCompareResults(data.comparisons || []);
      setCompareErrors(data.errors || []);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Unable to compare cities');
    } finally {
      setCompareLoading(false);
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    setErrorMessage('');
    try {
      const { data } = await api.put('/auth/profile', {
        fullName: profileForm.fullName,
        mobile: profileForm.mobile
      });
      onUserUpdate?.(data.user);
      setStatusMessage('Profile updated in MongoDB.');
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Unable to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const enableBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      setErrorMessage('Browser notifications are not supported on this browser.');
      return;
    }
    const perm = await window.Notification.requestPermission();
    if (perm === 'granted') {
      new window.Notification('Weather Forecast Pro', {
        body: `Rain alerts enabled for >= ${prefs.rainThreshold}% rain probability.`
      });
      setStatusMessage('Browser rain notifications enabled!');
    } else {
      setErrorMessage('Notification permission was not granted.');
    }
  };

  const isCurrentCitySaved = useMemo(
    () => Boolean(weather && savedCities.some((s) => s.city.toLowerCase() === weather.city.toLowerCase())),
    [weather, savedCities]
  );

  const activeHourlyList = useMemo(() => {
    if (!weather) return [];
    return hourlyMode === 'today' ? weather.todayHourly || [] : weather.next24Hours || [];
  }, [weather, hourlyMode]);

  const activeDailyList = useMemo(() => {
    if (!weather) return [];
    return dailyMode === '5day' ? weather.forecast5Day || [] : weather.forecast7Day || [];
  }, [weather, dailyMode]);

  const alertCount = (weather?.alerts?.length || 0) + (rainNoticeBanner ? 1 : 0);

  const selectNav = (id) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  return (
    <div className="dashboard-layout">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand">
            <span className="brand-badge"><WeatherIcon condition="Clear" icon="01d" size={26} /></span>
            <div>
              <b>Weather Pro</b>
              <small>Forecast Studio</small>
            </div>
          </div>
          <button type="button" className="mobile-close-btn" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => selectNav(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === 'alerts' && alertCount > 0 && <span className="nav-badge">{alertCount}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            {user.avatar ? (
              <img src={user.avatar} alt={user.fullName} className="avatar-img" />
            ) : (
              <span className="avatar-fallback">{(user.fullName || 'U').charAt(0).toUpperCase()}</span>
            )}
            <div>
              <strong>{user.fullName || 'User'}</strong>
              <small>{user.email}</small>
            </div>
          </div>
          <button type="button" className="nav-item logout-nav" onClick={logout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-workspace">
        <header className="workspace-topbar glass-panel">
          <div className="topbar-left">
            <button type="button" className="menu-toggle-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu size={20} />
            </button>
            <div className="search-autocomplete-wrap">
              <form
                className="topbar-search-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchWeatherByCity(cityQuery, true);
                }}
              >
                <Search size={17} className="search-lead-icon" />
                <input
                  type="text"
                  value={cityQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search any city worldwide..."
                  aria-label="Search city"
                />
                <button type="submit" className="search-submit-btn" disabled={loading}>
                  {loading ? '...' : 'Search'}
                </button>
              </form>

              {showSuggestions && suggestions.length > 0 && (
                <ul className="suggestions-dropdown" role="listbox">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => fetchWeatherByCity(item.city, true)}
                      >
                        <MapPin size={14} />
                        <span>
                          <strong>{item.city}</strong>
                          <small>{[item.admin1, item.country].filter(Boolean).join(', ')}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="topbar-controls">
            <button type="button" className="gps-btn" onClick={detectCurrentLocation} disabled={loading} title="Detect GPS location">
              <Navigation size={16} />
              <span className="hide-sm">My Location</span>
            </button>

            <button
              type="button"
              className="unit-pill"
              onClick={() => persistPreferences({ ...prefs, tempUnit: prefs.tempUnit === 'C' ? 'F' : 'C' })}
              title="Toggle °C / °F"
            >
              °{prefs.tempUnit}
            </button>

            <button
              type="button"
              className="icon-pill"
              onClick={() => persistPreferences({ ...prefs, theme: prefs.theme === 'dark' ? 'light' : 'dark' })}
              aria-label="Toggle dark mode"
              title="Toggle Dark / Light Mode"
            >
              {prefs.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="icon-pill bell-pill"
              onClick={() => selectNav('alerts')}
              aria-label="Weather alerts"
            >
              <Bell size={18} />
              {alertCount > 0 && <span className="dot-badge">{alertCount}</span>}
            </button>
          </div>
        </header>

        {rainNoticeBanner && (
          <div className="rain-notification-banner" role="status">
            <CloudRain size={18} />
            <span>{rainNoticeBanner}</span>
            <button type="button" onClick={() => selectNav('alerts')}>View Alerts</button>
          </div>
        )}

        {(statusMessage || errorMessage) && (
          <div className={`status-strip ${errorMessage ? 'is-error' : 'is-info'}`}>
            <span>{errorMessage || statusMessage}</span>
            <button type="button" onClick={() => { setStatusMessage(''); setErrorMessage(''); }} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}

        <main className="workspace-content fade-in-view" key={activeTab}>
          {activeTab === 'dashboard' && weather && (
            <>
              <section className="hero-weather-grid">
                <article className="hero-weather-card">
                  <div className="hero-top-row">
                    <div>
                      <span className="source-pill">{weather.metadata?.source || 'Live Weather API'}</span>
                      <h2>{weather.city}{weather.admin1 ? `, ${weather.admin1}` : ''}, {weather.country}</h2>
                      <p className="hero-desc">{weather.description} · Updated {formatTimeOnly(weather.observedAt)}</p>
                    </div>
                    <button
                      type="button"
                      className={`fav-star-btn ${isCurrentCitySaved ? 'saved' : ''}`}
                      onClick={handleSaveCity}
                    >
                      <Heart size={16} fill={isCurrentCitySaved ? 'currentColor' : 'none'} />
                      <span>{isCurrentCitySaved ? 'Saved' : 'Save City'}</span>
                    </button>
                  </div>

                  <div className="hero-main-row">
                    <div className="hero-temp-wrap">
                      <WeatherIcon condition={weather.condition} icon={weather.icon} size={96} />
                      <div>
                        <div className="hero-temp">{formatTemp(weather.temperature, prefs.tempUnit)}</div>
                        <div className="hero-feels">
                          Feels like {formatTemp(weather.feelsLike, prefs.tempUnit)} · Rain {weather.rainProbability}%
                        </div>
                      </div>
                    </div>

                    <div className="hero-sun-times">
                      <div><Sunrise size={16} /><span>Sunrise</span><strong>{formatTimeOnly(weather.sunrise)}</strong></div>
                      <div><Sunset size={16} /><span>Sunset</span><strong>{formatTimeOnly(weather.sunset)}</strong></div>
                    </div>
                  </div>
                </article>

                <div className="metrics-mini-grid">
                  <div className="metric-card glass-panel"><Droplets size={18} /><span>Humidity</span><strong>{weather.humidity}%</strong></div>
                  <div className="metric-card glass-panel"><Wind size={18} /><span>Wind</span><strong>{formatWind(weather.windSpeed, prefs.windUnit)}</strong></div>
                  <div className="metric-card glass-panel"><Gauge size={18} /><span>Pressure</span><strong>{weather.pressure} hPa</strong></div>
                  <div className="metric-card glass-panel"><Eye size={18} /><span>Visibility</span><strong>{weather.visibility} km</strong></div>
                  <div className="metric-card glass-panel"><Sun size={18} /><span>UV Index</span><strong>{weather.uvIndex} ({getUvLabel(weather.uvIndex)})</strong></div>
                  <div className="metric-card glass-panel"><Compass size={18} /><span>Direction</span><strong>{getWindCompass(weather.windDirection)}</strong></div>
                </div>
              </section>

              <section className="two-col-charts">
                <article className="glass-panel panel-card">
                  <div className="panel-head">
                    <div>
                      <h3>Next 24 Hours Forecast</h3>
                      <small className="muted-text">Temperature &amp; rainfall probability (Real API Data)</small>
                    </div>
                    <button type="button" className="text-link-btn" onClick={() => selectNav('hourly')}>Full Hourly</button>
                  </div>
                  <HourlyForecastChart data={weather.next24Hours} tempUnit={prefs.tempUnit} windUnit={prefs.windUnit} />
                </article>

                <article className="glass-panel panel-card">
                  <div className="panel-head">
                    <div>
                      <h3>7-Day Outlook</h3>
                      <small className="muted-text">Min / max temperature &amp; rain probability</small>
                    </div>
                    <button type="button" className="text-link-btn" onClick={() => selectNav('daily')}>Full 7-Day</button>
                  </div>
                  <DailyForecastChart data={weather.forecast7Day} tempUnit={prefs.tempUnit} />
                </article>
              </section>

              <section className="two-col-charts">
                <article className="glass-panel panel-card">
                  <div className="panel-head">
                    <h3>Favourite Cities</h3>
                    <button type="button" className="text-link-btn" onClick={() => selectNav('favourites')}>Manage</button>
                  </div>
                  {savedCities.length === 0 ? (
                    <p className="muted-text">No favourite cities saved yet. Click "Save City" above.</p>
                  ) : (
                    <div className="chip-list">
                      {savedCities.map((item) => (
                        <div key={item._id} className="city-chip">
                          <button type="button" onClick={() => fetchWeatherByCity(item.city, true)}>
                            {item.city} {item.country ? `(${item.country})` : ''}
                          </button>
                          <button type="button" className="chip-del" onClick={() => handleDeleteSavedCity(item._id)} aria-label="Remove">
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>

                <article className="glass-panel panel-card">
                  <div className="panel-head">
                    <h3>Recent Searches</h3>
                    <button type="button" className="text-link-btn" onClick={() => selectNav('search')}>Compare Cities</button>
                  </div>
                  {history.length === 0 ? (
                    <p className="muted-text">Search a city to record weather history in MongoDB.</p>
                  ) : (
                    <div className="history-list">
                      {history.slice(0, 5).map((item) => (
                        <div key={item._id} className="history-row">
                          <div>
                            <strong>{item.city}</strong>
                            <small>{formatTemp(item.temperature, prefs.tempUnit)} · {item.condition}</small>
                          </div>
                          <button type="button" className="pill-toggle" onClick={() => fetchWeatherByCity(item.city, false)}>
                            Load
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              </section>
            </>
          )}

          {activeTab === 'current' && weather && (
            <section className="glass-panel panel-card">
              <div className="panel-head">
                <div>
                  <h2>Current Weather Details — {weather.city}, {weather.country}</h2>
                  <p className="muted-text">{weather.metadata?.predictionMethod}</p>
                </div>
                <span className="source-pill">{weather.metadata?.source}</span>
              </div>

              <div className="current-detail-hero">
                <WeatherIcon condition={weather.condition} icon={weather.icon} size={110} />
                <div>
                  <div className="hero-temp">{formatTemp(weather.temperature, prefs.tempUnit)}</div>
                  <p className="lead-condition">{weather.description}</p>
                  <p className="muted-text">
                    Coordinates: {weather.latitude?.toFixed(2)}, {weather.longitude?.toFixed(2)} · Timezone: {weather.timezone}
                  </p>
                </div>
              </div>

              <div className="metrics-detail-grid">
                <div className="metric-card glass-panel"><Thermometer size={20} /><span>Feels Like</span><strong>{formatTemp(weather.feelsLike, prefs.tempUnit)}</strong></div>
                <div className="metric-card glass-panel"><Droplets size={20} /><span>Humidity</span><strong>{weather.humidity}%</strong></div>
                <div className="metric-card glass-panel"><Wind size={20} /><span>Wind Speed</span><strong>{formatWind(weather.windSpeed, prefs.windUnit)}</strong></div>
                <div className="metric-card glass-panel"><Compass size={20} /><span>Wind Direction</span><strong>{getWindCompass(weather.windDirection)} ({weather.windDirection ?? 0}°)</strong></div>
                <div className="metric-card glass-panel"><Gauge size={20} /><span>Surface Pressure</span><strong>{weather.pressure} hPa</strong></div>
                <div className="metric-card glass-panel"><Eye size={20} /><span>Visibility</span><strong>{weather.visibility} km</strong></div>
                <div className="metric-card glass-panel"><Sun size={20} /><span>UV Index</span><strong>{weather.uvIndex} · {getUvLabel(weather.uvIndex)}</strong></div>
                <div className="metric-card glass-panel"><CloudRain size={20} /><span>Cloud Cover</span><strong>{weather.cloudCover}%</strong></div>
                <div className="metric-card glass-panel"><Sunrise size={20} /><span>Sunrise</span><strong>{formatTimeOnly(weather.sunrise)}</strong></div>
                <div className="metric-card glass-panel"><Sunset size={20} /><span>Sunset</span><strong>{formatTimeOnly(weather.sunset)}</strong></div>
              </div>
            </section>
          )}

          {activeTab === 'hourly' && weather && (
            <section className="stack-gap">
              <article className="glass-panel panel-card">
                <div className="panel-head">
                  <div>
                    <h2>Hourly Weather Prediction — {weather.city}</h2>
                    <small className="muted-text">{weather.metadata?.predictionMethod}</small>
                  </div>
                  <div className="segmented-tabs">
                    <button
                      type="button"
                      className={hourlyMode === 'today' ? 'active' : ''}
                      onClick={() => setHourlyMode('today')}
                    >
                      Today&apos;s Hourly
                    </button>
                    <button
                      type="button"
                      className={hourlyMode === 'next24' ? 'active' : ''}
                      onClick={() => setHourlyMode('next24')}
                    >
                      Next 24 Hours
                    </button>
                  </div>
                </div>
                <HourlyForecastChart data={activeHourlyList} tempUnit={prefs.tempUnit} windUnit={prefs.windUnit} />
              </article>

              <article className="glass-panel panel-card">
                <h3>Humidity &amp; Wind Speed Trend</h3>
                <HourlyWindHumidityChart data={activeHourlyList} windUnit={prefs.windUnit} />
              </article>

              <article className="glass-panel panel-card">
                <h3>Hourly Breakdown</h3>
                <div className="hourly-strip">
                  {activeHourlyList.map((hour) => (
                    <div key={hour.time} className="hour-tile">
                      <span>{hour.hourLabel}</span>
                      <WeatherIcon condition={hour.condition} icon={hour.icon} size={38} />
                      <strong>{formatTemp(hour.temperature, prefs.tempUnit)}</strong>
                      <small>Rain: {hour.rainProbability}%</small>
                      <small>Wind: {formatWind(hour.windSpeed, prefs.windUnit)}</small>
                      <small>Hum: {hour.humidity}%</small>
                    </div>
                  ))}
                </div>
              </article>
            </section>
          )}

          {activeTab === 'daily' && weather && (
            <section className="stack-gap">
              <article className="glass-panel panel-card">
                <div className="panel-head">
                  <div>
                    <h2>Extended Future Forecast — {weather.city}</h2>
                    <small className="muted-text">
                      Source: {weather.metadata?.source} · Real API forecast data (clearly distinct from AI-estimated forecasts)
                    </small>
                  </div>
                  <div className="segmented-tabs">
                    <button
                      type="button"
                      className={dailyMode === '5day' ? 'active' : ''}
                      onClick={() => setDailyMode('5day')}
                    >
                      5-Day Forecast
                    </button>
                    <button
                      type="button"
                      className={dailyMode === '7day' ? 'active' : ''}
                      onClick={() => setDailyMode('7day')}
                    >
                      7-Day Forecast
                    </button>
                  </div>
                </div>
                <DailyForecastChart data={activeDailyList} tempUnit={prefs.tempUnit} />
              </article>

              <div className="daily-cards-grid">
                {activeDailyList.map((day, idx) => (
                  <article key={day.date} className="glass-panel daily-card">
                    <div className="daily-card-head">
                      <strong>{formatDayLabel(day.date, idx)}</strong>
                      <WeatherIcon condition={day.condition} icon={day.icon} size={46} />
                    </div>
                    <p className="daily-cond">{day.description}</p>
                    <div className="daily-temps">
                      <span className="temp-max">{formatTemp(day.tempMax, prefs.tempUnit)}</span>
                      <span className="temp-min">{formatTemp(day.tempMin, prefs.tempUnit)}</span>
                    </div>
                    <div className="daily-meta">
                      <span>Rain Prob: <b>{day.rainProbability}%</b></span>
                      <span>Humidity: <b>{day.humidity}%</b></span>
                      <span>Max Wind: <b>{formatWind(day.windSpeedMax, prefs.windUnit)}</b></span>
                      <span>UV Max: <b>{day.uvIndexMax}</b></span>
                      <span>Sunrise: <b>{formatTimeOnly(day.sunrise)}</b></span>
                      <span>Sunset: <b>{formatTimeOnly(day.sunset)}</b></span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'search' && (
            <section className="stack-gap">
              <article className="glass-panel panel-card">
                <div className="panel-head">
                  <div>
                    <h2>Compare Weather Across Cities</h2>
                    <small className="muted-text">Enter 2 to 4 city names separated by commas</small>
                  </div>
                  <GitCompare size={20} />
                </div>

                <form className="compare-form" onSubmit={handleCompareCities}>
                  <input
                    type="text"
                    value={compareInput}
                    onChange={(e) => setCompareInput(e.target.value)}
                    placeholder="e.g., Pune, Mumbai, Bengaluru, Delhi"
                    required
                  />
                  <button type="submit" className="primary-btn" disabled={compareLoading}>
                    {compareLoading ? 'Comparing...' : 'Compare Cities'}
                  </button>
                </form>

                {compareErrors.length > 0 && (
                  <p className="form-message error">
                    Could not resolve: {compareErrors.map((e) => e.city).join(', ')}
                  </p>
                )}

                {compareResults.length > 0 && (
                  <>
                    <CityComparisonChart cities={compareResults} tempUnit={prefs.tempUnit} windUnit={prefs.windUnit} />
                    <div className="compare-grid">
                      {compareResults.map((item) => (
                        <div key={`${item.city}-${item.latitude}`} className="compare-card glass-panel">
                          <div className="daily-card-head">
                            <strong>{item.city}, {item.country}</strong>
                            <WeatherIcon condition={item.condition} icon={item.icon} size={40} />
                          </div>
                          <div className="compare-temp">{formatTemp(item.temperature, prefs.tempUnit)}</div>
                          <small>{item.description}</small>
                          <div className="daily-meta">
                            <span>Feels Like: <b>{formatTemp(item.feelsLike, prefs.tempUnit)}</b></span>
                            <span>Humidity: <b>{item.humidity}%</b></span>
                            <span>Wind: <b>{formatWind(item.windSpeed, prefs.windUnit)}</b></span>
                            <span>UV Index: <b>{item.uvIndex}</b></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </article>

              <article className="glass-panel panel-card">
                <h3>Recent Searched Cities (MongoDB History)</h3>
                {history.length === 0 ? (
                  <p className="muted-text">No recent searches yet.</p>
                ) : (
                  <div className="history-list">
                    {history.map((item) => (
                      <div key={item._id} className="history-row">
                        <div>
                          <strong>{item.city}, {item.country}</strong>
                          <small>
                            {formatTemp(item.temperature, prefs.tempUnit)} · {item.description} · Humidity {item.humidity}%
                          </small>
                        </div>
                        <button
                          type="button"
                          className="pill-toggle"
                          onClick={() => {
                            fetchWeatherByCity(item.city, false);
                            selectNav('dashboard');
                          }}
                        >
                          Open
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </section>
          )}

          {activeTab === 'favourites' && (
            <section className="glass-panel panel-card">
              <div className="panel-head">
                <div>
                  <h2>Favourite Cities</h2>
                  <small className="muted-text">Live weather snapshots for your saved locations</small>
                </div>
                {weather && !isCurrentCitySaved && (
                  <button type="button" className="primary-btn compact-btn" onClick={handleSaveCity}>
                    Save {weather.city}
                  </button>
                )}
              </div>

              {savedWeather.length === 0 && savedCities.length === 0 ? (
                <p className="muted-text">You have not saved any favourite cities yet.</p>
              ) : (
                <div className="compare-grid">
                  {(savedWeather.length > 0 ? savedWeather : savedCities).map((entry) => {
                    const live = entry.weather;
                    return (
                      <article key={entry._id} className="compare-card glass-panel">
                        <div className="daily-card-head">
                          <div>
                            <strong>{entry.city}</strong>
                            <small className="muted-text">{entry.country}</small>
                          </div>
                          {live && <WeatherIcon condition={live.condition} icon={live.icon} size={42} />}
                        </div>
                        {live ? (
                          <>
                            <div className="compare-temp">{formatTemp(live.temperature, prefs.tempUnit)}</div>
                            <p className="daily-cond">{live.description}</p>
                            <div className="daily-meta">
                              <span>Humidity: <b>{live.humidity}%</b></span>
                              <span>Wind: <b>{formatWind(live.windSpeed, prefs.windUnit)}</b></span>
                            </div>
                          </>
                        ) : (
                          <p className="muted-text">Loading snapshot...</p>
                        )}
                        <div className="card-actions-row">
                          <button
                            type="button"
                            className="pill-toggle"
                            onClick={() => {
                              fetchWeatherByCity(entry.city, false);
                              selectNav('dashboard');
                            }}
                          >
                            View Forecast
                          </button>
                          <button
                            type="button"
                            className="danger-icon-btn"
                            onClick={() => handleDeleteSavedCity(entry._id)}
                            aria-label={`Delete ${entry.city}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'alerts' && (
            <section className="stack-gap">
              <article className="glass-panel panel-card">
                <div className="panel-head">
                  <div>
                    <h2>Weather Alerts &amp; Rain Notifications — {weather?.city || prefs.defaultCity}</h2>
                    <small className="muted-text">Derived from live API forecast thresholds</small>
                  </div>
                  <button type="button" className="pill-toggle" onClick={enableBrowserNotifications}>
                    Enable Browser Alerts
                  </button>
                </div>

                {weather?.alerts?.length ? (
                  <div className="alerts-list">
                    {weather.alerts.map((alert) => (
                      <div key={alert.id} className={`alert-item severity-${alert.severity}`}>
                        <AlertTriangle size={20} />
                        <div>
                          <div className="alert-title-row">
                            <strong>{alert.title}</strong>
                            <span>{alert.source}</span>
                          </div>
                          <p>{alert.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-alert-box">
                    <Sun size={24} />
                    <div>
                      <strong>No Severe Weather Alerts</strong>
                      <p className="muted-text">Current and 24-hour API metrics for {weather?.city} are within normal thresholds.</p>
                    </div>
                  </div>
                )}
              </article>

              <article className="glass-panel panel-card">
                <h3>Rain Probability Notification Rule</h3>
                <div className="setting-row">
                  <div>
                    <strong>Alert me when rain probability reaches {prefs.rainThreshold}%+</strong>
                    <small className="muted-text">Checks next 24-hour API forecast whenever a location is loaded</small>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={10}
                    value={prefs.rainThreshold}
                    onChange={(e) => persistPreferences({ ...prefs, rainThreshold: Number(e.target.value) })}
                  />
                </div>
              </article>
            </section>
          )}

          {activeTab === 'map' && (
            <section className="glass-panel panel-card">
              <WeatherMapPanel weather={weather} tempUnit={prefs.tempUnit} />
            </section>
          )}

          {activeTab === 'settings' && (
            <section className="glass-panel panel-card settings-panel">
              <h2>Application Settings</h2>
              <p className="muted-text">Preferences are stored in MongoDB and synced across sessions.</p>

              <div className="setting-row">
                <div>
                  <strong>Temperature Unit</strong>
                  <small className="muted-text">Switch between Celsius (°C) and Fahrenheit (°F)</small>
                </div>
                <div className="segmented-tabs">
                  <button
                    type="button"
                    className={prefs.tempUnit === 'C' ? 'active' : ''}
                    onClick={() => persistPreferences({ ...prefs, tempUnit: 'C' })}
                  >
                    Celsius (°C)
                  </button>
                  <button
                    type="button"
                    className={prefs.tempUnit === 'F' ? 'active' : ''}
                    onClick={() => persistPreferences({ ...prefs, tempUnit: 'F' })}
                  >
                    Fahrenheit (°F)
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Wind Speed Unit</strong>
                  <small className="muted-text">Display wind speed in km/h or mph</small>
                </div>
                <div className="segmented-tabs">
                  <button
                    type="button"
                    className={prefs.windUnit === 'kmh' ? 'active' : ''}
                    onClick={() => persistPreferences({ ...prefs, windUnit: 'kmh' })}
                  >
                    km/h
                  </button>
                  <button
                    type="button"
                    className={prefs.windUnit === 'mph' ? 'active' : ''}
                    onClick={() => persistPreferences({ ...prefs, windUnit: 'mph' })}
                  >
                    mph
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Appearance Theme</strong>
                  <small className="muted-text">Choose Light or Dark glassmorphism mode</small>
                </div>
                <div className="segmented-tabs">
                  <button
                    type="button"
                    className={prefs.theme === 'light' ? 'active' : ''}
                    onClick={() => persistPreferences({ ...prefs, theme: 'light' })}
                  >
                    Light Mode
                  </button>
                  <button
                    type="button"
                    className={prefs.theme === 'dark' ? 'active' : ''}
                    onClick={() => persistPreferences({ ...prefs, theme: 'dark' })}
                  >
                    Dark Mode
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Rain Probability Notifications</strong>
                  <small className="muted-text">Show alerts when hourly rain probability exceeds threshold</small>
                </div>
                <button
                  type="button"
                  className={`pill-toggle ${prefs.rainNotifications ? 'active' : ''}`}
                  onClick={() => persistPreferences({ ...prefs, rainNotifications: !prefs.rainNotifications })}
                >
                  {prefs.rainNotifications ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Default Startup City</strong>
                  <small className="muted-text">City loaded automatically when you sign in</small>
                </div>
                <div className="inline-input-btn">
                  <input
                    type="text"
                    value={prefs.defaultCity}
                    onChange={(e) => setPrefs((p) => ({ ...p, defaultCity: e.target.value }))}
                  />
                  <button type="button" className="primary-btn compact-btn" onClick={() => persistPreferences(prefs)}>
                    Save
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="glass-panel panel-card profile-panel">
              <div className="profile-header">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.fullName} className="profile-avatar-lg" />
                ) : (
                  <span className="profile-avatar-fallback">{(user.fullName || 'U').charAt(0).toUpperCase()}</span>
                )}
                <div>
                  <h2>{user.fullName}</h2>
                  <p className="muted-text">{user.email}</p>
                  <span className="source-pill">
                    Auth Provider: {user.authProvider === 'google' ? 'Google OAuth 2.0' : user.authProvider === 'both' ? 'Email + Google' : 'Email & Password'}
                  </span>
                </div>
              </div>

              <div className="profile-stats-row">
                <div className="metric-card glass-panel"><span>Favourite Cities</span><strong>{savedCities.length}</strong></div>
                <div className="metric-card glass-panel"><span>Search History</span><strong>{history.length}</strong></div>
                <div className="metric-card glass-panel"><span>Member Since</span><strong>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Active'}</strong></div>
              </div>

              <form className="profile-form" onSubmit={handleProfileSave}>
                <label htmlFor="profile-fullname">Full Name</label>
                <input
                  id="profile-fullname"
                  type="text"
                  minLength={3}
                  maxLength={80}
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  required
                />

                <label htmlFor="profile-mobile">Mobile Number</label>
                <input
                  id="profile-mobile"
                  type="tel"
                  value={profileForm.mobile}
                  onChange={(e) => setProfileForm((p) => ({ ...p, mobile: e.target.value }))}
                  placeholder="+91 9876543210"
                />

                <button type="submit" className="primary-btn compact-btn" disabled={profileSaving}>
                  {profileSaving ? 'Saving...' : 'Update Profile'}
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
