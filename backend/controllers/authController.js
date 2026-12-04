const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const {
  OAUTH_STATE_COOKIE,
  clearOAuthStateCookie,
  clearSessionCookie,
  setOAuthStateCookie,
  setSessionCookie
} = require('../config/authCookie');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobilePattern = /^\+?[0-9\s-]{7,16}$/;

const createToken = (userId, rememberMe = true) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: rememberMe ? '30d' : '1d' });

const formatUser = (user) => ({
  id: user._id,
  fullName: user.username,
  email: user.email,
  mobile: user.mobile || '',
  avatar: user.avatar || '',
  authProvider: user.authProvider || 'local',
  preferences: {
    tempUnit: user.preferences?.tempUnit || 'C',
    windUnit: user.preferences?.windUnit || 'kmh',
    theme: user.preferences?.theme || 'light',
    rainNotifications: user.preferences?.rainNotifications ?? true,
    rainThreshold: user.preferences?.rainThreshold ?? 50,
    defaultCity: user.preferences?.defaultCity || 'Pune'
  },
  createdAt: user.createdAt
});

const getCookieValue = (req, name) => {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : '';
};

const getRequestOrigin = (req) => {
  const fwdHost = req?.headers?.['x-forwarded-host'];
  const fwdProto = req?.headers?.['x-forwarded-proto'];
  if (fwdHost && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(fwdHost))) {
    return `${fwdProto || 'http'}://${fwdHost}`;
  }
  return process.env.FRONTEND_URL || 'http://127.0.0.1:3000';
};

const getGoogleOAuthClient = (req) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;
  const origin = req ? getRequestOrigin(req) : (process.env.FRONTEND_URL || 'http://127.0.0.1:3000');
  const callbackUrl = req
    ? `${origin}/api/auth/google/callback`
    : (process.env.GOOGLE_CALLBACK_URL || `${origin}/api/auth/google/callback`);
  return new OAuth2Client(clientId, process.env.GOOGLE_CLIENT_SECRET || undefined, callbackUrl);
};

const upsertGoogleUser = async (payload) => {
  const email = (payload.email || '').trim().toLowerCase();
  const googleId = payload.sub;
  const fullName = (payload.name || email.split('@')[0] || 'Weather User').trim().slice(0, 80);
  const avatar = payload.picture || '';

  if (!email || !googleId || payload.email_verified === false) {
    throw Object.assign(new Error('Google account email could not be verified'), { status: 401 });
  }

  let user = await User.findOne({ $or: [{ googleId }, { email }] }).select('+password');

  if (!user) {
    user = await User.create({
      username: fullName.length >= 3 ? fullName : `${fullName} User`,
      email,
      googleId,
      avatar,
      authProvider: 'google',
      acceptedTerms: true,
      acceptedTermsAt: new Date()
    });
    return user;
  }

  user.googleId = user.googleId || googleId;
  if (avatar) user.avatar = avatar;
  if (user.authProvider === 'local' && user.password) {
    user.authProvider = 'both';
  }
  await user.save();
  return user;
};

const getAuthConfig = (req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    googleOAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    googleOneTapEnabled: Boolean(process.env.GOOGLE_CLIENT_ID)
  });
};

const register = async (req, res) => {
  try {
    const { fullName, email, mobile, password, confirmPassword, acceptedTerms } = req.body || {};
    const name = typeof fullName === 'string' ? fullName.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedMobile = typeof mobile === 'string' ? mobile.trim() : '';

    if (
      !name ||
      !normalizedEmail ||
      typeof password !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !password ||
      !confirmPassword
    ) {
      return res.status(400).json({ message: 'Full name, email, password and password confirmation are required' });
    }

    if (name.length < 3 || name.length > 80) {
      return res.status(400).json({ message: 'Full name must be between 3 and 80 characters' });
    }

    if (normalizedEmail.length > 254 || !emailPattern.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    if (!normalizedMobile || !mobilePattern.test(normalizedMobile)) {
      return res.status(400).json({ message: 'Please enter a valid mobile number (7 to 15 digits)' });
    }

    if (Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Password must be between 8 and 72 bytes' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirmation do not match' });
    }

    if (acceptedTerms !== true) {
      return res.status(400).json({ message: 'Please accept the Terms and Conditions to create an account' });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({
      username: name,
      email: normalizedEmail,
      mobile: normalizedMobile,
      password: hashedPassword,
      authProvider: 'local',
      acceptedTerms: true,
      acceptedTermsAt: new Date()
    });

    res.status(201).json({
      message: 'Registration successful. You can now log in.'
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Registration failed:', error);
    res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password, rememberMe = true } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (normalizedEmail.length > 254 || !emailPattern.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.password) {
      return res.status(401).json({
        message: 'This account uses Google Sign-In. Please continue with Google or reset your password.'
      });
    }

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    setSessionCookie(res, createToken(user._id, Boolean(rememberMe)), Boolean(rememberMe));
    res.json({
      message: 'Login successful',
      user: formatUser(user)
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ message: 'Login failed. Please try again.' });
  }
};

const googleTokenLogin = async (req, res) => {
  try {
    const { credential, rememberMe = true } = req.body || {};
    const client = getGoogleOAuthClient();

    if (!client) {
      return res.status(503).json({
        message: 'Google authentication is not configured. Add GOOGLE_CLIENT_ID in backend/.env.'
      });
    }

    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ message: 'Google credential token is required' });
    }

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const user = await upsertGoogleUser(ticket.getPayload());
    setSessionCookie(res, createToken(user._id, Boolean(rememberMe)), Boolean(rememberMe));

    res.json({
      message: 'Google authentication successful',
      user: formatUser(user)
    });
  } catch (error) {
    console.error('Google token login failed:', error);
    res.status(error.status || 401).json({
      message: error.status ? error.message : 'Google token verification failed. Please try again.'
    });
  }
};

const startGoogleOAuth = (req, res) => {
  const frontendUrl = getRequestOrigin(req);
  const client = getGoogleOAuthClient(req);

  if (!client || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.redirect(`${frontendUrl}/login?error=google_not_configured`);
  }

  const state = crypto.randomBytes(24).toString('hex');
  setOAuthStateCookie(res, state);

  const authUrl = client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    state
  });

  res.redirect(authUrl);
};

const handleGoogleOAuthCallback = async (req, res) => {
  const frontendUrl = getRequestOrigin(req);
  const { code, state, error } = req.query;
  const savedState = getCookieValue(req, OAUTH_STATE_COOKIE);
  clearOAuthStateCookie(res);

  if (error || !code || !state || !savedState || state !== savedState) {
    return res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
  }

  try {
    const client = getGoogleOAuthClient(req);
    if (!client || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.redirect(`${frontendUrl}/login?error=google_not_configured`);
    }

    const { tokens } = await client.getToken(String(code));
    if (!tokens.id_token) {
      return res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const user = await upsertGoogleUser(ticket.getPayload());
    setSessionCookie(res, createToken(user._id, true), true);
    res.redirect(`${frontendUrl}/`);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    res.redirect(`${frontendUrl}/login?error=google_auth_failed`);
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || !emailPattern.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.json({
        message: 'If an account exists for that email, password reset instructions have been prepared.'
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const response = {
      message: 'Password reset token generated. Enter the reset code below within 15 minutes.'
    };

    if (process.env.NODE_ENV !== 'production') {
      response.devResetToken = rawToken;
    }

    res.json(response);
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Unable to process password reset right now.' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body || {};

    if (!token || typeof token !== 'string') {
      return res.status(400).json({ message: 'Reset code is required' });
    }

    if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Password must be between 8 and 72 bytes' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirmation do not match' });
    }

    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    if (user.authProvider === 'google') {
      user.authProvider = 'both';
    }
    await user.save();

    res.json({ message: 'Password reset successful. You can now log in with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Unable to reset password. Please try again.' });
  }
};

const getProfile = async (req, res) => {
  res.json(formatUser(req.user));
};

const updateProfile = async (req, res) => {
  try {
    const { fullName, mobile, preferences } = req.body || {};
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (typeof fullName === 'string') {
      const trimmed = fullName.trim();
      if (trimmed.length < 3 || trimmed.length > 80) {
        return res.status(400).json({ message: 'Full name must be between 3 and 80 characters' });
      }
      user.username = trimmed;
    }

    if (typeof mobile === 'string') {
      const trimmedMobile = mobile.trim();
      if (trimmedMobile && !mobilePattern.test(trimmedMobile)) {
        return res.status(400).json({ message: 'Please enter a valid mobile number' });
      }
      user.mobile = trimmedMobile;
    }

    if (preferences && typeof preferences === 'object') {
      const currentPrefs = user.preferences ? user.preferences.toObject?.() || user.preferences : {};
      const nextPrefs = { ...currentPrefs };

      if (preferences.tempUnit === 'C' || preferences.tempUnit === 'F') {
        nextPrefs.tempUnit = preferences.tempUnit;
      }
      if (preferences.windUnit === 'kmh' || preferences.windUnit === 'mph') {
        nextPrefs.windUnit = preferences.windUnit;
      }
      if (preferences.theme === 'light' || preferences.theme === 'dark') {
        nextPrefs.theme = preferences.theme;
      }
      if (typeof preferences.rainNotifications === 'boolean') {
        nextPrefs.rainNotifications = preferences.rainNotifications;
      }
      if (typeof preferences.rainThreshold === 'number' && preferences.rainThreshold >= 10 && preferences.rainThreshold <= 100) {
        nextPrefs.rainThreshold = preferences.rainThreshold;
      }
      if (typeof preferences.defaultCity === 'string' && preferences.defaultCity.trim()) {
        nextPrefs.defaultCity = preferences.defaultCity.trim().slice(0, 80);
      }

      user.preferences = nextPrefs;
    }

    await user.save();
    res.json({ message: 'Profile and preferences updated', user: formatUser(user) });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Unable to update profile' });
  }
};

const logout = (req, res) => {
  clearSessionCookie(res);
  res.json({ message: 'Logged out successfully' });
};

module.exports = {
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
};
