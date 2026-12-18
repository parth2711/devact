const SyncData = require('../models/SyncData');
const User = require('../models/User');
const { getUserRepos, getUserActivity, getUserStats, getContributionCalendar, resolveGithubToken } = require('../services/github.service');

async function getRequestGithubContext(req) {
  const userDoc = await User.findById(req.user._id).select('+githubAccessToken');
  return {
    username: req.user.githubUsername || userDoc?.githubUsername,
    token: resolveGithubToken(userDoc),
  };
}

// @desc    Get GitHub repositories (from cache or live fallback)
// @route   GET /api/github/repos
// @access  Private
const getGithubRepos = async (req, res) => {
  try {
    const { username, token } = await getRequestGithubContext(req);
    if (!username) {
      return res.status(400).json({ message: 'GitHub username not set. Update your profile first.' });
    }

    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (syncData?.github?.repos?.length) {
      return res.json(syncData.github.repos);
    }

    const repos = await getUserRepos(username, token);
    res.json(repos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get recent GitHub activity (from cache or live fallback)
// @route   GET /api/github/activity
// @access  Private
const getGithubActivity = async (req, res) => {
  try {
    const { username, token } = await getRequestGithubContext(req);
    if (!username) {
      return res.status(400).json({ message: 'GitHub username not set. Update your profile first.' });
    }

    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (syncData?.github?.activity?.length) {
      return res.json(syncData.github.activity);
    }

    const activity = await getUserActivity(username, token);
    res.json(activity);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get GitHub profile stats (from cache or live fallback)
// @route   GET /api/github/stats
// @access  Private
const getGithubStats = async (req, res) => {
  try {
    const { username, token } = await getRequestGithubContext(req);
    if (!username) {
      return res.status(400).json({ message: 'GitHub username not set. Update your profile first.' });
    }

    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (syncData?.github?.stats) {
      return res.json(syncData.github.stats);
    }

    const stats = await getUserStats(username, token);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get GitHub contribution calendar (live, uses OAuth or server token)
// @route   GET /api/github/contributions
// @access  Private
const getGithubContributions = async (req, res) => {
  try {
    const { username, token } = await getRequestGithubContext(req);
    if (!username) {
      return res.status(400).json({ message: 'GitHub username not set.' });
    }
    const calendar = await getContributionCalendar(username, token);
    if (!calendar) {
      return res.status(503).json({ message: 'Could not fetch contribution data. Reconnect GitHub OAuth or configure GITHUB_TOKEN.' });
    }
    res.json(calendar);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getGithubRepos, getGithubActivity, getGithubStats, getGithubContributions };
