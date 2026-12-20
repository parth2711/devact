const SyncData = require('../models/SyncData');
const UpsolveItem = require('../models/UpsolveItem');
const JournalEntry = require('../models/JournalEntry');
const User = require('../models/User');
const { getUserStats, getUserRepos, resolveGithubToken } = require('../services/github.service');
const { getUserInfo } = require('../services/codeforces.service');
const { getLeetCodeStats } = require('../services/leetcode.service');
const { syncUserData } = require('../services/sync.service');
const { buildPracticeWorkspace } = require('./cp.controller');

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function buildRecentGithubDaily(syncData) {
  const calendarWeeks = syncData?.github?.calendar?.weeks;
  const activity = syncData?.github?.activity;
  if (!calendarWeeks?.length && !activity?.length) return null;

  const countsByDate = new Map();

  if (Array.isArray(calendarWeeks) && calendarWeeks.length > 0) {
    for (const week of calendarWeeks) {
      for (const day of week.contributionDays || []) {
        if (day?.date) {
          countsByDate.set(day.date, Number(day.contributionCount) || 0);
        }
      }
    }
  } else if (Array.isArray(activity)) {
    for (const ev of activity) {
      if (!ev?.createdAt) continue;
      const dateKey = String(ev.createdAt).slice(0, 10);
      const weight =
        ev.type === 'PushEvent' ? Math.max(1, Number(ev.payload?.commits) || 1) : 1;
      countsByDate.set(dateKey, (countsByDate.get(dateKey) || 0) + weight);
    }
  }

  const daily = [];
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  let total30d = 0;
  let activeDays30d = 0;
  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(todayUtc.getTime() - offset * 86400000);
    const key = d.toISOString().split('T')[0];
    const count = countsByDate.get(key) || 0;
    daily.push({ date: key, count });
    total30d += count;
    if (count > 0) activeDays30d++;
  }

  return { daily, total30d, activeDays30d };
}

function buildDashboardPayload(syncData, savedUpsolves = [], options = {}) {
  const workspace = buildPracticeWorkspace(syncData, savedUpsolves);
  const nextProblemRaw = workspace.items.find((it) => it.status !== 'upsolved') || null;
  const nextProblem = nextProblemRaw
    ? {
        problemKey: nextProblemRaw.problemKey,
        platform: nextProblemRaw.platform,
        title: nextProblemRaw.title,
        link: nextProblemRaw.link,
        rating: nextProblemRaw.rating,
        verdict: nextProblemRaw.verdict,
        isDue: nextProblemRaw.isDue,
      }
    : null;

  const decayAlerts = (syncData.skillDecay?.items || [])
    .filter((item) => item.daysSince > 10)
    .slice(0, 3);

  const data = {
    github: null,
    githubActivity: buildRecentGithubDaily(syncData),
    codeforces: null,
    leetcode: null,
    wakatime: null,
    stackoverflow: null,
    packages: null,
    lastSyncedAt: syncData.lastFullSync || null,
    shadow: null,
    upsolve: {
      ...workspace.summary,
      nextProblem,
    },
    decayAlerts,
    todayJournaled: Boolean(options.todayJournaled),
    syncing: false,
  };

  if (syncData.github?.stats) {
    const totalStars = (syncData.github.repos || []).reduce((sum, r) => sum + (r.stars || 0), 0);
    data.github = {
      username: syncData.github.stats.login,
      repos: syncData.github.stats.publicRepos,
      followers: syncData.github.stats.followers,
      totalStars,
      topLanguages: [...new Set((syncData.github.repos || []).map((r) => r.language).filter(Boolean))].slice(0, 5),
    };
  }

  if (syncData.codeforces?.userInfo) {
    data.codeforces = {
      handle: syncData.codeforces.userInfo.handle,
      rating: syncData.codeforces.userInfo.rating,
      maxRating: syncData.codeforces.userInfo.maxRating,
      rank: syncData.codeforces.userInfo.rank,
    };
  }

  if (syncData.leetcode?.stats) {
    data.leetcode = {
      username: syncData.leetcode.stats.username,
      totalSolved: syncData.leetcode.stats.solved?.all || 0,
      easy: syncData.leetcode.stats.solved?.easy || 0,
      medium: syncData.leetcode.stats.solved?.medium || 0,
      hard: syncData.leetcode.stats.solved?.hard || 0,
      ranking: syncData.leetcode.stats.ranking || 0,
    };
  }

  if (syncData.wakatime?.totalSeconds > 0) {
    data.wakatime = syncData.wakatime;
  }

  if (syncData.stackoverflow?.reputation > 0) {
    data.stackoverflow = syncData.stackoverflow;
  }

  if (syncData.packages?.npm?.length > 0 || syncData.packages?.pypi?.length > 0) {
    data.packages = syncData.packages;
  }

  data.shadow = { longestZeroStreak: 0, oldestRepo: null, lcStruggle: 0 };

  if (syncData.github?.calendar?.weeks) {
    let maxZero = 0;
    let currentZero = 0;
    syncData.github.calendar.weeks.forEach((w) => {
      w.contributionDays.forEach((d) => {
        if (d.contributionCount === 0) {
          currentZero++;
          maxZero = Math.max(maxZero, currentZero);
        } else {
          currentZero = 0;
        }
      });
    });
    data.shadow.longestZeroStreak = maxZero;
  }

  if (syncData.github?.repos?.length > 0) {
    const oldest = syncData.github.repos.reduce((prev, r) =>
      new Date(r.updatedAt) < new Date(prev.updatedAt) ? r : prev
    );
    data.shadow.oldestRepo = {
      name: oldest.name,
      daysAgo: Math.floor((Date.now() - new Date(oldest.updatedAt)) / 86400000),
    };
  }

  if (syncData.leetcode?.recentSubmissions?.length > 0) {
    data.shadow.lcStruggle = syncData.leetcode.recentSubmissions.filter((s) => s.status !== 'Accepted').length;
  }

  return data;
}

// @desc    Get aggregated dashboard data (from cache, fallback to live)
// @route   GET /api/dashboard
// @access  Private
const getDashboardData = async (req, res) => {
  try {
    const [userDoc, initialSyncData, savedUpsolves, todayJournalEntry] = await Promise.all([
      User.findById(req.user._id).select('+githubAccessToken'),
      SyncData.findOne({ userId: req.user._id }),
      UpsolveItem.find({ userId: req.user._id }).lean(),
      JournalEntry.exists({ userId: req.user._id, date: todayStr() }),
    ]);
    const user = userDoc || req.user;
    let syncData = initialSyncData;

    const missingGithub = Boolean(user.githubUsername && !syncData?.github?.stats);
    const missingCodeforces = Boolean(user.codeforcesHandle && !syncData?.codeforces?.userInfo);
    const missingLeetcode = Boolean(user.leetcodeUsername && !syncData?.leetcode?.stats);

    if (syncData?.lastFullSync && !missingGithub && !missingCodeforces && !missingLeetcode) {
      return res.json(
        buildDashboardPayload(syncData, savedUpsolves, { todayJournaled: Boolean(todayJournalEntry) })
      );
    }

    // Populate initial or newly-linked account data synchronously (serverless-safe)
    try {
      const updated = await syncUserData(user._id);
      if (updated) syncData = updated;
    } catch (err) {
      console.error('[Dashboard] Initial/incremental sync failed:', err.message);
    }

    if (syncData) {
      const payload = buildDashboardPayload(syncData, savedUpsolves, {
        todayJournaled: Boolean(todayJournalEntry),
      });
      if (user.githubUsername && !payload.github) {
        const token = resolveGithubToken(user);
        try {
          const [stats, repos] = await Promise.all([
            getUserStats(user.githubUsername, token),
            getUserRepos(user.githubUsername, token),
          ]);
          const totalStars = repos.reduce((sum, r) => sum + r.stars, 0);
          payload.github = {
            username: stats.login,
            repos: stats.publicRepos,
            followers: stats.followers,
            totalStars,
            topLanguages: [...new Set(repos.map((r) => r.language).filter(Boolean))].slice(0, 5),
          };
        } catch {
          /* ignore fallback failure */
        }
      }
      return res.json(payload);
    }

    // Final fallback if no SyncData document exists yet
    const data = { github: null, codeforces: null, leetcode: null, wakatime: null, stackoverflow: null, packages: null, syncing: false };
    const tasks = [];

    if (user.githubUsername) {
      const token = resolveGithubToken(user);
      tasks.push(
        Promise.all([getUserStats(user.githubUsername, token), getUserRepos(user.githubUsername, token)])
          .then(([stats, repos]) => {
            const totalStars = repos.reduce((sum, r) => sum + r.stars, 0);
            data.github = {
              username: stats.login,
              repos: stats.publicRepos,
              followers: stats.followers,
              totalStars,
              topLanguages: [...new Set(repos.map((r) => r.language).filter(Boolean))].slice(0, 5),
            };
          })
          .catch(() => {})
      );
    }

    if (user.codeforcesHandle) {
      tasks.push(
        getUserInfo(user.codeforcesHandle)
          .then((info) => {
            data.codeforces = {
              handle: info.handle,
              rating: info.rating,
              maxRating: info.maxRating,
              rank: info.rank,
            };
          })
          .catch(() => {})
      );
    }

    if (user.leetcodeUsername) {
      tasks.push(
        getLeetCodeStats(user.leetcodeUsername)
          .then((stats) => {
            data.leetcode = {
              username: stats.username,
              totalSolved: stats.solved.all,
              easy: stats.solved.easy,
              medium: stats.solved.medium,
              hard: stats.solved.hard,
              ranking: stats.ranking,
            };
          })
          .catch(() => {})
      );
    }

    await Promise.allSettled(tasks);
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboardData, buildDashboardPayload };
