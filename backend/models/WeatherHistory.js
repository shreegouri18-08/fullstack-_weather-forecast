const mongoose = require('mongoose');

const weatherHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, default: '' },
    latitude: { type: Number },
    longitude: { type: Number },
    temperature: { type: Number, required: true },
    feelsLike: { type: Number },
    humidity: { type: Number },
    windSpeed: { type: Number },
    pressure: { type: Number },
    visibility: { type: Number },
    uvIndex: { type: Number },
    condition: { type: String, default: '' },
    description: { type: String, default: '' },
    icon: { type: String, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('WeatherHistory', weatherHistorySchema);
