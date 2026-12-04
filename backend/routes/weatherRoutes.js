const express = require('express');
const protect = require('../middleware/auth');
const {
  searchWeather,
  autocompleteCities,
  compareCities,
  getHistory,
  saveCity,
  getSavedCities,
  getSavedCitiesWeather,
  deleteSavedCity
} = require('../controllers/weatherController');

const router = express.Router();

router.use(protect);
router.get('/search', searchWeather);
router.get('/autocomplete', autocompleteCities);
router.get('/compare', compareCities);
router.get('/history', getHistory);
router.post('/saved-cities', saveCity);
router.get('/saved-cities', getSavedCities);
router.get('/saved-cities/weather', getSavedCitiesWeather);
router.delete('/saved-cities/:id', deleteSavedCity);

module.exports = router;
