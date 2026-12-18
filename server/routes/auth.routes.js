const express = require('express');
const router = express.Router();
const { registerUser, loginUser, logoutUser, getMe, updateProfile, forgotPassword, resetPassword, COOKIE_OPTIONS } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateProfileUpdate } = require('../middleware/validate');
const passport = require('passport');
const jwt = require('jsonwebtoken');

const CONNECT_COOKIE = 'github_connect';

const getFrontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
const isGithubOAuthReady = () => Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

function hasValidConnectCookie(req) {
  const token = req.cookies?.[CONNECT_COOKIE];
  if (!token || !process.env.JWT_SECRET) return false;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return Boolean(payload?.connectUserId);
  } catch {
    return false;
  }
}

router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/logout', protect, logoutUser);
router.get('/me', protect, getMe);
router.patch('/profile', protect, validateProfileUpdate, updateProfile);
router.post('/forgotpassword', forgotPassword);
router.put('/resetpassword/:resettoken', resetPassword);

// GitHub OAuth routes (stateless JWT cookie flow safe for serverless deployments)
router.get('/github', (req, res, next) => {
  if (!isGithubOAuthReady()) {
    return res.redirect(`${getFrontendUrl()}/login?error=oauth_unconfigured`);
  }
  passport.authenticate('github', { session: false, scope: ['user:email', 'read:user'] })(req, res, next);
});

router.post('/github/connect/init', protect, (req, res) => {
  if (!isGithubOAuthReady()) {
    return res.status(503).json({ message: 'GitHub OAuth is not configured on the server.' });
  }
  const connectToken = jwt.sign(
    { connectUserId: req.user._id.toString() },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '5m' }
  );
  res.cookie(CONNECT_COOKIE, connectToken, {
    ...COOKIE_OPTIONS,
    maxAge: 5 * 60 * 1000,
  });
  if (req.session) {
    req.session.connectUserId = req.user._id.toString();
  }
  res.json({ ok: true });
});

router.get('/github/connect', (req, res, next) => {
  const frontendUrl = getFrontendUrl();
  if (!isGithubOAuthReady()) {
    return res.redirect(`${frontendUrl}/profile?error=oauth_unconfigured`);
  }
  if (!hasValidConnectCookie(req) && !req.session?.connectUserId) {
    return res.redirect(`${frontendUrl}/profile?error=session_missing`);
  }
  passport.authenticate('github', { session: false, scope: ['user:email', 'read:user'] })(req, res, next);
});

router.get(
  '/github/callback',
  (req, res, next) => {
    const frontendUrl = getFrontendUrl();
    if (!isGithubOAuthReady()) {
      return res.redirect(`${frontendUrl}/login?error=oauth_unconfigured`);
    }
    passport.authenticate('github', {
      session: false,
      failureRedirect: `${frontendUrl}/login?error=oauth_failed`,
    })(req, res, next);
  },
  (req, res) => {
    const frontendUrl = getFrontendUrl();
    res.clearCookie(CONNECT_COOKIE, COOKIE_OPTIONS);
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRE || '7d',
    });
    res.cookie('token', token, COOKIE_OPTIONS);
    res.redirect(`${frontendUrl}/oauth/callback`);
  }
);

module.exports = router;
