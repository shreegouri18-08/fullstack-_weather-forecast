const mongoose = require('mongoose');

const savedCitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, default: '' },
    admin1: { type: String, default: '' },
    latitude: { type: Number },
    longitude: { type: Number }
  },
  { timestamps: true }
);

savedCitySchema.index({ user: 1, city: 1 }, { unique: true });

module.exports = mongoose.model('SavedCity', savedCitySchema);
