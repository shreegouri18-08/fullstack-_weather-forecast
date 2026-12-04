const SESSION_COOKIE = 'weatherSession';
const OAUTH_STATE_COOKIE = 'weatherGoogleState';
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const REMEMBER_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
};

const setSessionCookie = (res, token, rememberMe = true) => {
  const options = { ...cookieOptions };
  if (rememberMe === true) {
    options.maxAge = REMEMBER_MAX_AGE;
  } else if (rememberMe === 'default') {
    options.maxAge = SESSION_MAX_AGE;
  }
  res.cookie(SESSION_COOKIE, token, options);
};

const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
};

const setOAuthStateCookie = (res, state) => {
  res.cookie(OAUTH_STATE_COOKIE, state, { ...cookieOptions, maxAge: 10 * 60 * 1000 });
};

const clearOAuthStateCookie = (res) => {
  res.clearCookie(OAUTH_STATE_COOKIE, cookieOptions);
};

module.exports = {
  SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  clearSessionCookie,
  setSessionCookie,
  setOAuthStateCookie,
  clearOAuthStateCookie
};
