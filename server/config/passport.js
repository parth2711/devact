const passport = require('passport');
const jwt = require('jsonwebtoken');
const GitHubStrategy = require('passport-github2').Strategy;
const User = require('../models/User');

function resolveConnectUserId(req) {
  const token = req.cookies?.github_connect;
  if (token && process.env.JWT_SECRET) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (payload?.connectUserId) return payload.connectUserId;
    } catch {
      /* ignore expired or malformed connect cookie */
    }
  }
  return req.session?.connectUserId || null;
}

function resolveCallbackUrl() {
  if (process.env.GITHUB_CALLBACK_URL) return process.env.GITHUB_CALLBACK_URL;
  if (process.env.FRONTEND_URL) {
    return `${process.env.FRONTEND_URL.replace(/\/$/, '')}/api/auth/github/callback`;
  }
  return 'http://localhost:5000/api/auth/github/callback';
}

function applyGithubProfile(user, profile, accessToken, { overwriteUsername = false } = {}) {
  user.githubId = profile.id;
  user.isGithubVerified = true;
  if (profile.username && (overwriteUsername || !user.githubUsername)) {
    user.githubUsername = profile.username;
  }
  if (!user.avatar && profile.photos?.[0]?.value) {
    user.avatar = profile.photos[0].value;
  }
  if (accessToken) {
    user.githubAccessToken = accessToken;
  }
}

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: resolveCallbackUrl(),
        scope: ['user:email', 'read:user'],
        proxy: true,
        passReqToCallback: true,
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const connectUserId = resolveConnectUserId(req);
          if (connectUserId) {
            const user = await User.findById(connectUserId).select('+githubAccessToken');
            if (user) {
              applyGithubProfile(user, profile, accessToken, { overwriteUsername: true });
              await user.save();
              if (req.session) req.session.connectUserId = null;
              return done(null, user);
            }
          }

          let user = await User.findOne({ githubId: profile.id }).select('+githubAccessToken');

          if (!user) {
            const email = profile.emails?.[0]?.value || null;
            if (email) {
              user = await User.findOne({ email }).select('+githubAccessToken');
            }

            if (user) {
              applyGithubProfile(user, profile, accessToken);
              await user.save();
            } else {
              user = await User.create({
                name: profile.displayName || profile.username,
                email: email || `${profile.username}@github.devact.local`,
                githubId: profile.id,
                isGithubVerified: true,
                githubUsername: profile.username,
                avatar: profile.photos?.[0]?.value || '',
                githubAccessToken: accessToken || undefined,
              });
            }
          } else {
            applyGithubProfile(user, profile, accessToken);
            await user.save();
          }

          return done(null, user);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
} else {
  console.warn('[Auth] GitHub OAuth is disabled: GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET is missing from environment variables.');
}

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;
