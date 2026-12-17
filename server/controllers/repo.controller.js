const SyncData = require('../models/SyncData');
const { getUserRepos } = require('../services/github.service');
const { getAggregateLanguages, getRepoDetails, getRepoLanguages, getRepoCommitActivity, getRepoTree } = require('../services/repo.service');
const { generateRepoFeedback } = require('../services/ai.service');

// @desc    Get top repos with language info
// @route   GET /api/repos
// @access  Private
const getRepos = async (req, res) => {
  try {
    const username = req.user.githubUsername;
    if (!username) {
      return res.status(400).json({ message: 'GitHub username not set. Update your profile first.' });
    }

    try {
      const repos = await getUserRepos(username, process.env.GITHUB_TOKEN);
      return res.json(repos);
    } catch (liveErr) {
      const syncData = await SyncData.findOne({ userId: req.user._id });
      if (syncData?.github?.repos?.length) {
        return res.json(syncData.github.repos);
      }
      throw liveErr;
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get aggregate language breakdown across all repos
// @route   GET /api/repos/languages
// @access  Private
const getLanguages = async (req, res) => {
  try {
    const username = req.user.githubUsername;
    if (!username) {
      return res.status(400).json({ message: 'GitHub username not set. Update your profile first.' });
    }

    const languages = await getAggregateLanguages(username, process.env.GITHUB_TOKEN);
    res.json(languages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get details + languages + activity + tree for a specific repo
// @route   GET /api/repos/:owner/:repo
// @access  Private
const getRepoDetail = async (req, res) => {
  try {
    const { owner, repo } = req.params;
    const token = process.env.GITHUB_TOKEN;

    const [detailsRes, languagesRes, activityRes] = await Promise.allSettled([
      getRepoDetails(owner, repo, token),
      getRepoLanguages(owner, repo, token),
      getRepoCommitActivity(owner, repo, token),
    ]);

    let details = detailsRes.status === 'fulfilled' ? detailsRes.value : null;
    if (!details) {
      const syncData = await SyncData.findOne({ userId: req.user._id });
      const cached = syncData?.github?.repos?.find((r) => r.name === repo);
      if (!cached) {
        throw detailsRes.reason || new Error('Failed to load repository details');
      }
      details = {
        ...cached,
        watchers: 0,
        openIssues: 0,
        size: 0,
        defaultBranch: 'main',
        createdAt: cached.updatedAt,
        topics: [],
      };
    }

    const languages = languagesRes.status === 'fulfilled' ? languagesRes.value : {};
    const activity = activityRes.status === 'fulfilled' ? activityRes.value : { owner: [], all: [] };

    let tree = [];
    try {
      tree = await getRepoTree(owner, repo, details.defaultBranch, token);
    } catch (e) {
      console.error('Failed to fetch tree: ', e.message);
    }

    res.json({ ...details, languages, activity, tree });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate AI feedback for a repository
// @route   POST /api/repos/:owner/:repo/feedback
// @access  Private
const getRepoFeedback = async (req, res) => {
  try {
    const { owner, repo } = req.params;
    const token = process.env.GITHUB_TOKEN;

    const [details, languages] = await Promise.all([
      getRepoDetails(owner, repo, token),
      getRepoLanguages(owner, repo, token),
    ]);

    let tree = [];
    try {
      tree = await getRepoTree(owner, repo, details.defaultBranch, token);
    } catch (e) {
      console.error('Failed to fetch tree for AI: ', e.message);
    }

    const feedback = await generateRepoFeedback(details, languages, tree);

    res.json({ feedback });
  } catch (error) {
    console.error('AI Feedback Error:', error);
    res.status(500).json({ message: error.message || 'Error generating feedback' });
  }
};

module.exports = { getRepos, getLanguages, getRepoDetail, getRepoFeedback };
