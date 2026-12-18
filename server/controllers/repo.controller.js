const SyncData = require('../models/SyncData');
const User = require('../models/User');
const { getUserRepos, resolveGithubToken } = require('../services/github.service');
const { getAggregateLanguages, getRepoDetails, getRepoLanguages, getRepoCommitActivity, getRepoTree } = require('../services/repo.service');
const { generateRepoFeedback } = require('../services/ai.service');

async function getRepoToken(req) {
  const userDoc = await User.findById(req.user._id).select('+githubAccessToken');
  return resolveGithubToken(userDoc);
}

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
      const token = await getRepoToken(req);
      const repos = await getUserRepos(username, token);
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

    const token = await getRepoToken(req);
    const languages = await getAggregateLanguages(username, token);
    res.json(languages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

async function resolveCachedRepo(userId, repoName) {
  const syncData = await SyncData.findOne({ userId });
  const cached = syncData?.github?.repos?.find((r) => r.name === repoName);
  if (!cached) return null;
  return {
    ...cached,
    watchers: 0,
    openIssues: 0,
    size: null,
    defaultBranch: 'main',
    createdAt: cached.updatedAt,
    topics: [],
    fromCache: true,
  };
}

// @desc    Get details + languages + activity + tree for a specific repo
// @route   GET /api/repos/:owner/:repo
// @access  Private
const getRepoDetail = async (req, res) => {
  try {
    const { owner, repo } = req.params;
    const token = await getRepoToken(req);

    const [detailsRes, languagesRes, activityRes] = await Promise.allSettled([
      getRepoDetails(owner, repo, token),
      getRepoLanguages(owner, repo, token),
      getRepoCommitActivity(owner, repo, token),
    ]);

    let details = detailsRes.status === 'fulfilled' ? detailsRes.value : null;
    if (!details) {
      details = await resolveCachedRepo(req.user._id, repo);
      if (!details) {
        throw detailsRes.reason || new Error('Failed to load repository details');
      }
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
    const token = await getRepoToken(req);

    const [detailsRes, languagesRes] = await Promise.allSettled([
      getRepoDetails(owner, repo, token),
      getRepoLanguages(owner, repo, token),
    ]);

    let details = detailsRes.status === 'fulfilled' ? detailsRes.value : null;
    if (!details) {
      details = await resolveCachedRepo(req.user._id, repo);
      if (!details) {
        details = {
          name: repo,
          description: '',
          language: 'Unknown',
          defaultBranch: 'main',
          topics: [],
        };
      }
    }

    const languages =
      languagesRes.status === 'fulfilled' && languagesRes.value && Object.keys(languagesRes.value).length > 0
        ? languagesRes.value
        : details.language
        ? { [details.language]: 100 }
        : {};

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
