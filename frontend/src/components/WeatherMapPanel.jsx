import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatTemp } from '../utils/weatherUtils';

export default function WeatherMapPanel({ weather, tempUnit = 'C' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const radarLayerRef = useRef(null);
  const markerRef = useRef(null);
  const [showRadar, setShowRadar] = useState(true);
  const [radarInfo, setRadarInfo] = useState('Loading live precipitation radar...');

  const lat = weather?.latitude ?? 18.5204;
  const lon = weather?.longitude ?? 73.8567;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lon],
      zoom: 8,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      radarLayerRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.setView([lat, lon], 8, { animate: true });

    if (markerRef.current) {
      markerRef.current.remove();
    }

    const label = weather
      ? `<strong>${weather.city}, ${weather.country}</strong><br/>${formatTemp(weather.temperature, tempUnit)} · ${weather.description}<br/>Humidity: ${weather.humidity}%`
      : 'Selected Location';

    markerRef.current = L.circleMarker([lat, lon], {
      radius: 10,
      fillColor: '#6366f1',
      color: '#ffffff',
      weight: 3,
      opacity: 1,
      fillOpacity: 0.9
    })
      .addTo(map)
      .bindPopup(label)
      .openPopup();
  }, [lat, lon, weather, tempUnit]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!showRadar) {
      if (radarLayerRef.current) {
        map.removeLayer(radarLayerRef.current);
        radarLayerRef.current = null;
      }
      setRadarInfo('Precipitation radar overlay hidden');
      return;
    }

    let cancelled = false;
    fetch('https://api.rainviewer.com/public/weather-maps.json')
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !mapRef.current) return;
        const frames = data?.radar?.past || [];
        const latest = frames[frames.length - 1];
        if (!latest?.path) {
          setRadarInfo('Live radar tiles temporarily unavailable');
          return;
        }
        if (radarLayerRef.current) {
          mapRef.current.removeLayer(radarLayerRef.current);
        }
        radarLayerRef.current = L.tileLayer(
          `${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`,
          { opacity: 0.6, zIndex: 10, attribution: 'Radar &copy; RainViewer' }
        ).addTo(mapRef.current);
        setRadarInfo(`Live RainViewer Radar (${new Date(latest.time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
      })
      .catch(() => {
        if (!cancelled) setRadarInfo('Radar overlay unavailable offline');
      });

    return () => {
      cancelled = true;
    };
  }, [showRadar, lat, lon]);

  return (
    <div className="map-panel-wrap">
      <div className="map-toolbar">
        <div>
          <strong>Interactive Weather &amp; Radar Map</strong>
          <small className="muted-text">{radarInfo}</small>
        </div>
        <button
          type="button"
          className={`pill-toggle ${showRadar ? 'active' : ''}`}
          onClick={() => setShowRadar((prev) => !prev)}
        >
          {showRadar ? 'Radar: ON' : 'Radar: OFF'}
        </button>
      </div>
      <div ref={containerRef} className="leaflet-map-container" />
    </div>
  );
}
