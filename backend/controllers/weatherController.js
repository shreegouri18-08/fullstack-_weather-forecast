const WeatherHistory = require('../models/WeatherHistory');
const SavedCity = require('../models/SavedCity');
const { fetchCompleteWeather, searchCities } = require('../services/weatherApiService');

const searchWeather = async (req, res) => {
  try {
    const city = (req.query.city || '').trim();
    const latParam = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lonParam = req.query.lon !== undefined ? Number(req.query.lon) : undefined;
    const recordHistory = req.query.record !== 'false';

    if (!city && (latParam === undefined || lonParam === undefined || Number.isNaN(latParam) || Number.isNaN(lonParam))) {
      return res.status(400).json({ message: 'City name or GPS coordinates are required' });
    }

    const weather = await fetchCompleteWeather({ city, lat: latParam, lon: lonParam });

    if (recordHistory) {
      await WeatherHistory.create({
        user: req.user._id,
        city: weather.city,
        country: weather.country,
        latitude: weather.latitude,
        longitude: weather.longitude,
        temperature: weather.temperature,
        feelsLike: weather.feelsLike,
        humidity: weather.humidity,
        windSpeed: weather.windSpeed,
        pressure: weather.pressure,
        visibility: weather.visibility,
        uvIndex: weather.uvIndex,
        condition: weather.condition,
        description: weather.description,
        icon: weather.icon
      });
    }

    res.json(weather);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    if (error.response && error.response.status === 404) {
      return res.status(404).json({ message: 'City not found' });
    }
    console.error('Weather search failed:', error.message);
    res.status(503).json({ message: 'Weather service is unavailable', error: error.message });
  }
};

const autocompleteCities = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) {
      return res.json([]);
    }
    const cities = await searchCities(q, 6);
    res.json(cities);
  } catch (error) {
    console.error('City autocomplete failed:', error.message);
    res.status(503).json({ message: 'City search service unavailable' });
  }
};

const compareCities = async (req, res) => {
  try {
    const raw = (req.query.cities || '').trim();
    const names = raw
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .slice(0, 4);

    if (names.length < 2) {
      return res.status(400).json({ message: 'Provide at least 2 city names separated by commas to compare' });
    }

    const results = await Promise.allSettled(names.map((city) => fetchCompleteWeather({ city })));
    const comparisons = [];
    const errors = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        comparisons.push(result.value);
      } else {
        errors.push({ city: names[index], message: result.reason?.message || 'City not found' });
      }
    });

    if (!comparisons.length) {
      return res.status(404).json({ message: 'None of the requested cities could be resolved', errors });
    }

    res.json({ comparisons, errors });
  } catch (error) {
    console.error('City comparison failed:', error.message);
    res.status(503).json({ message: 'Unable to compare cities right now' });
  }
};

const getHistory = async (req, res) => {
  const history = await WeatherHistory.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);
  res.json(history);
};

const saveCity = async (req, res) => {
  const city = (req.body.city || '').trim();

  if (!city) {
    return res.status(400).json({ message: 'City name is required' });
  }

  try {
    const savedCity = await SavedCity.create({
      user: req.user._id,
      city,
      country: req.body.country || '',
      admin1: req.body.admin1 || '',
      latitude: typeof req.body.latitude === 'number' ? req.body.latitude : undefined,
      longitude: typeof req.body.longitude === 'number' ? req.body.longitude : undefined
    });
    res.status(201).json(savedCity);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'City is already saved in favourites' });
    }
    res.status(400).json({ message: error.message });
  }
};

const getSavedCities = async (req, res) => {
  const cities = await SavedCity.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(cities);
};

const getSavedCitiesWeather = async (req, res) => {
  try {
    const cities = await SavedCity.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10);
    const settled = await Promise.allSettled(
      cities.map((item) =>
        fetchCompleteWeather({
          city: item.city,
          lat: typeof item.latitude === 'number' ? item.latitude : undefined,
          lon: typeof item.longitude === 'number' ? item.longitude : undefined
        })
      )
    );

    const data = cities.map((item, idx) => ({
      _id: item._id,
      city: item.city,
      country: item.country,
      weather: settled[idx].status === 'fulfilled' ? settled[idx].value : null
    }));

    res.json(data);
  } catch (error) {
    console.error('Saved cities weather failed:', error.message);
    res.status(503).json({ message: 'Unable to load weather for favourite cities' });
  }
};

const deleteSavedCity = async (req, res) => {
  const deleted = await SavedCity.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!deleted) {
    return res.status(404).json({ message: 'Saved city not found' });
  }

  res.json({ message: 'Saved city deleted' });
};

module.exports = {
  searchWeather,
  autocompleteCities,
  compareCities,
  getHistory,
  saveCity,
  getSavedCities,
  getSavedCitiesWeather,
  deleteSavedCity
};
