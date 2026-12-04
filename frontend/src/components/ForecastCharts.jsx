import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { convertTemp, convertWind, formatDayLabel } from '../utils/weatherUtils';

export function HourlyForecastChart({ data = [], tempUnit = 'C', windUnit = 'kmh' }) {
  const chartData = data.map((item) => ({
    label: item.hourLabel,
    temp: convertTemp(item.temperature, tempUnit),
    rain: item.rainProbability ?? 0,
    humidity: item.humidity ?? 0,
    wind: convertWind(item.windSpeed, windUnit)
  }));

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="var(--muted)" />
          <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="var(--muted)" unit={`°${tempUnit}`} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 12 }} stroke="var(--muted)" unit="%" />
          <Tooltip
            contentStyle={{
              background: 'var(--card-solid)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              color: 'var(--text)'
            }}
          />
          <Legend />
          <Bar yAxisId="right" dataKey="rain" name="Rain Prob (%)" fill="#38bdf8" radius={[6, 6, 0, 0]} barSize={14} opacity={0.75} />
          <Area
            yAxisId="left"
            type="monotone"
            dataKey="temp"
            name={`Temp (°${tempUnit})`}
            stroke="#6366f1"
            strokeWidth={3}
            fill="url(#tempGrad)"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HourlyWindHumidityChart({ data = [], windUnit = 'kmh' }) {
  const chartData = data.map((item) => ({
    label: item.hourLabel,
    humidity: item.humidity ?? 0,
    wind: convertWind(item.windSpeed, windUnit)
  }));

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="var(--muted)" />
          <YAxis tick={{ fontSize: 12 }} stroke="var(--muted)" />
          <Tooltip
            contentStyle={{
              background: 'var(--card-solid)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              color: 'var(--text)'
            }}
          />
          <Legend />
          <Area type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#0ea5e9" fill="rgba(14,165,233,0.18)" strokeWidth={2.5} />
          <Line type="monotone" dataKey="wind" name={`Wind (${windUnit === 'mph' ? 'mph' : 'km/h'})`} stroke="#a855f7" strokeWidth={2.5} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyForecastChart({ data = [], tempUnit = 'C' }) {
  const chartData = data.map((item, idx) => ({
    day: formatDayLabel(item.date, idx),
    max: convertTemp(item.tempMax, tempUnit),
    min: convertTemp(item.tempMin, tempUnit),
    rain: item.rainProbability ?? 0
  }));

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={290}>
        <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="var(--muted)" />
          <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="var(--muted)" unit={`°${tempUnit}`} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 12 }} stroke="var(--muted)" unit="%" />
          <Tooltip
            contentStyle={{
              background: 'var(--card-solid)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              color: 'var(--text)'
            }}
          />
          <Legend />
          <Bar yAxisId="right" dataKey="rain" name="Rain Prob (%)" fill="#38bdf8" radius={[6, 6, 0, 0]} barSize={20} opacity={0.7} />
          <Line yAxisId="left" type="monotone" dataKey="max" name={`Max (°${tempUnit})`} stroke="#f97316" strokeWidth={3} dot={{ r: 4 }} />
          <Line yAxisId="left" type="monotone" dataKey="min" name={`Min (°${tempUnit})`} stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CityComparisonChart({ cities = [], tempUnit = 'C', windUnit = 'kmh' }) {
  const chartData = cities.map((c) => ({
    name: c.city,
    temp: convertTemp(c.temperature, tempUnit),
    humidity: c.humidity,
    wind: convertWind(c.windSpeed, windUnit)
  }));

  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height={270}>
        <BarChart data={chartData} margin={{ top: 12, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="var(--muted)" />
          <YAxis tick={{ fontSize: 12 }} stroke="var(--muted)" />
          <Tooltip
            contentStyle={{
              background: 'var(--card-solid)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              color: 'var(--text)'
            }}
          />
          <Legend />
          <Bar dataKey="temp" name={`Temp (°${tempUnit})`} fill="#6366f1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="humidity" name="Humidity (%)" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
          <Bar dataKey="wind" name={`Wind (${windUnit === 'mph' ? 'mph' : 'km/h'})`} fill="#a855f7" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
