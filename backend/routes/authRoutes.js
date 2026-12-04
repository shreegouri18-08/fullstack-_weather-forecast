const express = require('express');
const protect = require('../middleware/auth');
const {
  getAuthConfig,
  register,
  login,
  googleTokenLogin,
  startGoogleOAuth,
  handleGoogleOAuthCallback,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  logout
} = require('../controllers/authController');

const router = express.Router();

router.get('/config', getAuthConfig);
router.post('/register', register);
router.post('/login', login);
router.post('/google', googleTokenLogin);
router.get('/google', startGoogleOAuth);
router.get('/google/callback', handleGoogleOAuthCallback);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/logout', logout);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);

module.exports = router;
