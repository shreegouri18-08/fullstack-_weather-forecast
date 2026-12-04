const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 3,
      maxlength: 80
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email']
    },
    mobile: {
      type: String,
      trim: true,
      default: ''
    },
    password: {
      type: String,
      required: [
        function () {
          return this.authProvider !== 'google';
        },
        'Password is required'
      ],
      minlength: 8,
      select: false
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true
    },
    avatar: {
      type: String,
      default: ''
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local'
    },
    acceptedTerms: {
      type: Boolean,
      default: false
    },
    acceptedTermsAt: {
      type: Date
    },
    resetPasswordToken: {
      type: String,
      select: false
    },
    resetPasswordExpires: {
      type: Date,
      select: false
    },
    preferences: {
      tempUnit: { type: String, enum: ['C', 'F'], default: 'C' },
      windUnit: { type: String, enum: ['kmh', 'mph'], default: 'kmh' },
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      rainNotifications: { type: Boolean, default: true },
      rainThreshold: { type: Number, default: 50, min: 10, max: 100 },
      defaultCity: { type: String, default: 'Pune', trim: true }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
