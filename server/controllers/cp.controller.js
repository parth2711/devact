const SyncData = require('../models/SyncData');
const UpsolveItem = require('../models/UpsolveItem');
const { getUserInfo, getSubmissions, getRatingHistory } = require('../services/codeforces.service');
const { getLeetCodeStats, getRecentSubmissions } = require('../services/leetcode.service');
const { generateProblemHint } = require('../services/ai.service');
const crypto = require('crypto');
const User = require('../models/User');

function sanitizeHttpUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

function buildPracticeWorkspace(syncData, savedItems) {
  const nowMs = Date.now();
  const savedByKey = new Map(savedItems.map((doc) => [doc.problemKey, doc]));
  const seenKeys = new Set();
  const merged = [];

  const cfRaw = syncData?.practiceReview?.codeforces || [];
  for (const p of cfRaw) {
    const key = `cf:${p.contestId}-${p.index}`;
    seenKeys.add(key);
    const saved = savedByKey.get(key);
    if (saved?.status === 'dismissed') continue;

    const status = saved?.status || 'queued';
    const nextReviewAt = saved?.nextReviewAt || null;
    const isDue = Boolean(
      status === 'reviewing' && nextReviewAt && new Date(nextReviewAt).getTime() <= nowMs
    );

    merged.push({
      problemKey: key,
      platform: 'codeforces',
      title: `${p.index}. ${p.name}`,
      link: p.link,
      editorialLink: p.contestId ? `https://codeforces.com/contest/${p.contestId}` : '',
      rating: p.rating || null,
      verdict: p.verdict || '',
      tags: saved?.tags?.length ? saved.tags : p.tags || [],
      submittedAt: p.submittedAt || null,
      status,
      notes: saved?.notes || '',
      mistakes: saved?.mistakes || [],
      reviewStage: saved?.reviewStage || 0,
      nextReviewAt,
      upsolvedAt: saved?.upsolvedAt || null,
      hints: saved?.hints || { level1: '', level2: '', level3: '' },
      isDue,
    });
  }

  const lcRaw = syncData?.practiceReview?.leetcode || [];
  for (const p of lcRaw) {
    const key = `lc:${p.titleSlug}`;
    seenKeys.add(key);
    const saved = savedByKey.get(key);
    if (saved?.status === 'dismissed') continue;

    const status = saved?.status || 'queued';
    const nextReviewAt = saved?.nextReviewAt || null;
    const isDue = Boolean(
      status === 'reviewing' && nextReviewAt && new Date(nextReviewAt).getTime() <= nowMs
    );

    merged.push({
      problemKey: key,
      platform: 'leetcode',
      title: p.title,
      link: p.link,
      editorialLink: p.editorialLink || '',
      rating: null,
      verdict: p.verdict || '',
      tags: saved?.tags || [],
      submittedAt: p.submittedAt || null,
      status,
      notes: saved?.notes || '',
      mistakes: saved?.mistakes || [],
      reviewStage: saved?.reviewStage || 0,
      nextReviewAt,
      upsolvedAt: saved?.upsolvedAt || null,
      hints: saved?.hints || { level1: '', level2: '', level3: '' },
      isDue,
    });
  }

  // Include persisted custom / historical items no longer in the latest sync window
  for (const saved of savedItems) {
    if (seenKeys.has(saved.problemKey) || saved.status === 'dismissed') continue;
    const isDue = Boolean(
      saved.status === 'reviewing' &&
        saved.nextReviewAt &&
        new Date(saved.nextReviewAt).getTime() <= nowMs
    );
    merged.push({
      problemKey: saved.problemKey,
      platform: saved.platform,
      title: saved.title,
      link: saved.link || '',
      editorialLink: saved.editorialLink || '',
      rating: saved.rating || null,
      verdict: saved.verdict || '',
      tags: saved.tags || [],
      submittedAt: saved.createdAt || null,
      status: saved.status,
      notes: saved.notes || '',
      mistakes: saved.mistakes || [],
      reviewStage: saved.reviewStage || 0,
      nextReviewAt: saved.nextReviewAt || null,
      upsolvedAt: saved.upsolvedAt || null,
      hints: saved.hints || { level1: '', level2: '', level3: '' },
      isDue,
    });
  }

  // Sort: due items first, then queued, then reviewing (soonest first), then upsolved
  const rank = (item) => {
    if (item.isDue) return 0;
    if (item.status === 'queued') return 1;
    if (item.status === 'reviewing') return 2;
    return 3;
  };
  merged.sort((a, b) => {
    const r = rank(a) - rank(b);
    if (r !== 0) return r;
    if (a.nextReviewAt && b.nextReviewAt) {
      return new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime();
    }
    return new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime();
  });

  const mistakeCounts = new Map();
  let queuedCount = 0;
  let reviewingCount = 0;
  let dueCount = 0;
  let upsolvedCount = 0;

  for (const item of merged) {
    if (item.status === 'queued') queuedCount++;
    if (item.status === 'reviewing') reviewingCount++;
    if (item.isDue) dueCount++;
    if (item.status === 'upsolved') upsolvedCount++;
    for (const m of item.mistakes || []) {
      mistakeCounts.set(m, (mistakeCounts.get(m) || 0) + 1);
    }
  }

  const topMistakes = Array.from(mistakeCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label, count]) => ({ label, count }));

  return {
    items: merged,
    summary: {
      queuedCount,
      reviewingCount,
      dueCount,
      upsolvedCount,
      activeCount: queuedCount + reviewingCount,
      topMistakes,
    },
  };
}

// @desc    Get Codeforces user stats (from cache)
// @route   GET /api/cp/stats
// @access  Private
const getCPStats = async (req, res) => {
  try {
    const handle = req.user.codeforcesHandle;
    if (!handle) {
      return res.status(400).json({ message: 'Codeforces handle not set. Update your profile first.' });
    }

    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (syncData?.codeforces?.userInfo && syncData?.codeforces?.ratingHistory) {
      return res.json({
        userInfo: syncData.codeforces.userInfo,
        ratingHistory: syncData.codeforces.ratingHistory,
      });
    }

    // Fallback to live
    const [userInfo, ratingHistory] = await Promise.all([
      getUserInfo(handle),
      getRatingHistory(handle),
    ]);
    res.json({ userInfo, ratingHistory });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get recent Codeforces submissions (from cache)
// @route   GET /api/cp/submissions
// @access  Private
const getCPSubmissions = async (req, res) => {
  try {
    const handle = req.user.codeforcesHandle;
    if (!handle) {
      return res.status(400).json({ message: 'Codeforces handle not set. Update your profile first.' });
    }

    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (syncData?.codeforces?.submissions) {
      return res.json(syncData.codeforces.submissions);
    }

    const submissions = await getSubmissions(handle, 20);
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get LeetCode stats (from cache)
// @route   GET /api/cp/leetcode
// @access  Private
const getLeetCode = async (req, res) => {
  try {
    const username = req.user.leetcodeUsername;
    if (!username) {
      return res.status(400).json({ message: 'LeetCode username not set. Update your profile first.' });
    }

    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (syncData?.leetcode?.stats) {
      return res.json(syncData.leetcode.stats);
    }

    const stats = await getLeetCodeStats(username);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get practice review (failed problems + persisted upsolve queue)
// @route   GET /api/cp/practice-review
// @access  Private
const getPracticeReview = async (req, res) => {
  try {
    const [syncData, savedItems] = await Promise.all([
      SyncData.findOne({ userId: req.user._id }).lean(),
      UpsolveItem.find({ userId: req.user._id }).lean(),
    ]);

    const workspace = buildPracticeWorkspace(syncData, savedItems);

    res.json({
      codeforces: syncData?.practiceReview?.codeforces || [],
      leetcode: syncData?.practiceReview?.leetcode || [],
      failedPlatforms: syncData?.practiceReview?.failedPlatforms || [],
      lastSyncedAt: syncData?.practiceReview?.lastSyncedAt || null,
      items: workspace.items,
      summary: workspace.summary,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create or update an upsolve queue item (notes, mistakes, status, spaced repetition)
// @route   PUT /api/cp/upsolve
// @access  Private
const upsertUpsolveItem = async (req, res) => {
  try {
    const {
      problemKey: rawKey,
      platform = 'custom',
      title,
      link = '',
      editorialLink = '',
      rating = null,
      verdict = '',
      tags,
      status,
      notes,
      mistakes,
      reviewIntervalDays,
    } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ message: 'Problem title is required.' });
    }

    const problemKey =
      typeof rawKey === 'string' && rawKey.trim()
        ? rawKey.trim().slice(0, 140)
        : `custom:${crypto.randomBytes(6).toString('hex')}`;

    const existing = await UpsolveItem.findOne({ userId: req.user._id, problemKey });

    const allowedPlatform = ['codeforces', 'leetcode', 'custom'].includes(platform)
      ? platform
      : 'custom';

    const update = {
      userId: req.user._id,
      problemKey,
      platform: existing?.platform || allowedPlatform,
      title: title.trim().slice(0, 200),
      link: sanitizeHttpUrl(link) || existing?.link || '',
      editorialLink: sanitizeHttpUrl(editorialLink) || existing?.editorialLink || '',
      rating: typeof rating === 'number' ? rating : existing?.rating ?? null,
      verdict: typeof verdict === 'string' ? verdict.trim().slice(0, 80) : existing?.verdict || '',
    };

    if (Array.isArray(tags)) {
      update.tags = tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
    }
    if (typeof notes === 'string') {
      update.notes = notes.slice(0, 4000);
    }
    if (Array.isArray(mistakes)) {
      update.mistakes = mistakes.map((m) => String(m).trim()).filter(Boolean).slice(0, 8);
    }

    if (typeof reviewIntervalDays === 'number' && reviewIntervalDays > 0) {
      const days = Math.min(90, Math.max(1, Math.round(reviewIntervalDays)));
      update.status = 'reviewing';
      update.nextReviewAt = new Date(Date.now() + days * 86400000);
      update.lastReviewedAt = new Date();
      update.reviewStage = (existing?.reviewStage || 0) + 1;
      update.upsolvedAt = null;
    } else if (['queued', 'reviewing', 'upsolved', 'dismissed'].includes(status)) {
      update.status = status;
      if (status === 'upsolved') {
        update.upsolvedAt = new Date();
        update.nextReviewAt = null;
      } else if (status === 'queued') {
        update.upsolvedAt = null;
        update.nextReviewAt = null;
      }
    }

    const saved = await UpsolveItem.findOneAndUpdate(
      { userId: req.user._id, problemKey },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    res.json({ item: saved });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate or retrieve a progressive AI hint (Level 1, 2, or 3)
// @route   POST /api/cp/upsolve/hint
// @access  Private
const requestUpsolveHint = async (req, res) => {
  try {
    const { problemKey, platform = 'custom', title, link = '', rating = null, verdict = '', tags = [], level = 1, notes = '' } = req.body;
    const hintLevel = Number(level);
    if (![1, 2, 3].includes(hintLevel)) {
      return res.status(400).json({ message: 'Hint level must be 1, 2, or 3.' });
    }
    if (!problemKey || !title) {
      return res.status(400).json({ message: 'problemKey and title are required.' });
    }

    const existing = await UpsolveItem.findOne({ userId: req.user._id, problemKey }).lean();
    const field = `level${hintLevel}`;
    if (existing?.hints?.[field]) {
      return res.json({ level: hintLevel, hint: existing.hints[field], cached: true });
    }

    const hint = await generateProblemHint({
      platform,
      title,
      rating,
      verdict,
      tags: Array.isArray(tags) ? tags : [],
      level: hintLevel,
      notes: notes || existing?.notes || '',
    });

    await UpsolveItem.findOneAndUpdate(
      { userId: req.user._id, problemKey },
      {
        $set: {
          [`hints.${field}`]: hint,
          platform: ['codeforces', 'leetcode', 'custom'].includes(platform) ? platform : 'custom',
          title: String(title).trim().slice(0, 200),
          link: sanitizeHttpUrl(link) || existing?.link || '',
          rating: typeof rating === 'number' ? rating : existing?.rating ?? null,
          verdict: typeof verdict === 'string' ? verdict.trim().slice(0, 80) : existing?.verdict || '',
        },
        $setOnInsert: {
          userId: req.user._id,
          problemKey,
          status: 'queued',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ level: hintLevel, hint, cached: false });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Dismiss or delete an upsolve item
// @route   DELETE /api/cp/upsolve/:key
// @access  Private
const removeUpsolveItem = async (req, res) => {
  try {
    const problemKey = decodeURIComponent(req.params.key || '');
    if (!problemKey) {
      return res.status(400).json({ message: 'Problem key is required.' });
    }

    if (problemKey.startsWith('custom:')) {
      await UpsolveItem.deleteOne({ userId: req.user._id, problemKey });
    } else {
      await UpsolveItem.findOneAndUpdate(
        { userId: req.user._id, problemKey },
        { $set: { status: 'dismissed', title: problemKey } },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }

    res.json({ removed: true, problemKey });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get skill decay data (from cache)
// @route   GET /api/cp/skills/decay
// @access  Private
const getSkillDecay = async (req, res) => {
  try {
    const syncData = await SyncData.findOne({ userId: req.user._id });
    if (!syncData?.skillDecay) {
      return res.json({ items: [], lastComputedAt: null });
    }
    res.json(syncData.skillDecay);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -- Verification endpoints remain unchanged --

const initCodeforcesVerification = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const token = 'devact-verify-' + crypto.randomBytes(8).toString('hex');
    user.codeforcesVerificationToken = token;
    await user.save();
    res.json({ token });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const checkCodeforcesVerification = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const handle = user.codeforcesHandle;
    const token = user.codeforcesVerificationToken;
    if (!handle || !token) {
      return res.status(400).json({ message: 'Handle or verification token not set' });
    }
    const userInfo = await getUserInfo(handle);
    if ((userInfo.firstName === token) || (userInfo.lastName === token)) {
      user.isCodeforcesVerified = true;
      user.codeforcesVerificationToken = undefined;
      await user.save();
      return res.json({ message: 'Codeforces account verified successfully', verified: true });
    } else {
      return res.status(400).json({
        message: 'Verification failed. Please ensure you have set your Codeforces First Name or Last Name to the token exactly.',
        verified: false,
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getLeetCodeSubmissions = async (req, res) => {
  try {
    const username = req.user.leetcodeUsername;
    if (!username) {
      return res.status(400).json({ message: 'LeetCode username not set.' });
    }
    const submissions = await getRecentSubmissions(username);
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCPStats,
  getCPSubmissions,
  getLeetCode,
  getLeetCodeSubmissions,
  getPracticeReview,
  upsertUpsolveItem,
  requestUpsolveHint,
  removeUpsolveItem,
  getSkillDecay,
  initCodeforcesVerification,
  checkCodeforcesVerification,
  buildPracticeWorkspace,
};