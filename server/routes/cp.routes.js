const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/cp.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/stats', protect, getCPStats);
router.get('/submissions', protect, getCPSubmissions);
router.get('/leetcode', protect, getLeetCode);
router.get('/leetcode/submissions', protect, getLeetCodeSubmissions);
router.get('/practice-review', protect, getPracticeReview);
router.put('/upsolve', protect, upsertUpsolveItem);
router.post('/upsolve/hint', protect, requestUpsolveHint);
router.delete('/upsolve/:key', protect, removeUpsolveItem);
router.get('/skills/decay', protect, getSkillDecay);
router.get('/codeforces/verify/init', protect, initCodeforcesVerification);
router.post('/codeforces/verify/check', protect, checkCodeforcesVerification);

module.exports = router;