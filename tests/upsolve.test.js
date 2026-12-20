import { describe, it, expect, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { buildPracticeWorkspace } = require('../server/controllers/cp.controller');
const { buildDashboardPayload } = require('../server/controllers/dashboard.controller');
const { generateProblemHint } = require('../server/services/ai.service');

describe('Smart Upsolve Queue & AI Hints', () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalGeminiKey;
  });

  it('merges synced CF/LC failed attempts with persisted upsolve items and prioritizes due items', () => {
    const now = Date.now();
    const syncData = {
      practiceReview: {
        codeforces: [
          {
            name: 'Tree Jumps',
            index: 'D',
            contestId: 2070,
            rating: 1600,
            verdict: 'WRONG_ANSWER',
            tags: ['dp', 'trees'],
            link: 'https://codeforces.com/contest/2070/problem/D',
            submittedAt: new Date(now - 3600000),
          },
          {
            name: 'Dismissed Problem',
            index: 'A',
            contestId: 2070,
            rating: 800,
            verdict: 'WRONG_ANSWER',
            tags: ['math'],
            link: 'https://codeforces.com/contest/2070/problem/A',
            submittedAt: new Date(now - 7200000),
          },
        ],
        leetcode: [
          {
            title: 'Burst Balloons',
            titleSlug: 'burst-balloons',
            verdict: 'Time Limit Exceeded',
            link: 'https://leetcode.com/problems/burst-balloons/',
            editorialLink: 'https://leetcode.com/problems/burst-balloons/editorial/',
            submittedAt: new Date(now - 1800000),
          },
        ],
      },
    };

    const savedItems = [
      {
        problemKey: 'cf:2070-D',
        platform: 'codeforces',
        title: 'D. Tree Jumps',
        status: 'reviewing',
        notes: 'Check modulo arithmetic on depth sums',
        mistakes: ['Edge Case', 'Overflow / Types'],
        reviewStage: 1,
        nextReviewAt: new Date(now - 60000), // overdue
        hints: { level1: 'Use BFS by depth', level2: '', level3: '' },
      },
      {
        problemKey: 'cf:2070-A',
        platform: 'codeforces',
        title: 'A. Dismissed Problem',
        status: 'dismissed',
      },
      {
        problemKey: 'custom:1234',
        platform: 'custom',
        title: 'CSES Grid Paths',
        status: 'upsolved',
        mistakes: ['Edge Case'],
        notes: 'Remember boundary zeroing',
        createdAt: new Date(now - 86400000),
      },
    ];

    const workspace = buildPracticeWorkspace(syncData, savedItems);

    expect(workspace.items.map((i) => i.problemKey)).toEqual([
      'cf:2070-D', // due first
      'lc:burst-balloons', // queued second
      'custom:1234', // upsolved last
    ]);
    expect(workspace.items[0].isDue).toBe(true);
    expect(workspace.items[0].tags).toEqual(['dp', 'trees']);
    expect(workspace.summary).toEqual({
      queuedCount: 1,
      reviewingCount: 1,
      dueCount: 1,
      upsolvedCount: 1,
      activeCount: 2,
      topMistakes: [
        { label: 'Edge Case', count: 2 },
        { label: 'Overflow / Types', count: 1 },
      ],
    });
  });

  it('throws a clear error from generateProblemHint when GEMINI_API_KEY is not configured', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      generateProblemHint({
        platform: 'codeforces',
        title: 'D. Tree Jumps',
        rating: 1600,
        verdict: 'WRONG_ANSWER',
        level: 1,
      })
    ).rejects.toThrow('GEMINI_API_KEY is not configured');
  });

  it('populates nextProblem, decayAlerts, and todayJournaled in buildDashboardPayload', () => {
    const syncData = {
      lastFullSync: '2026-12-20T00:00:00.000Z',
      practiceReview: {
        codeforces: [
          {
            name: 'Tree Jumps',
            index: 'D',
            contestId: 2070,
            rating: 1600,
            verdict: 'WRONG_ANSWER',
            tags: ['dp'],
            link: 'https://codeforces.com/contest/2070/problem/D',
            submittedAt: new Date('2026-12-19T12:00:00.000Z'),
          },
        ],
        leetcode: [],
      },
      skillDecay: {
        items: [
          { name: 'dynamic programming', type: 'tag', daysSince: 21, recommendation: 'https://codeforces.com/problemset?tags=dp' },
          { name: 'rust', type: 'language', daysSince: 14, recommendation: 'https://github.com' },
          { name: 'javascript', type: 'language', daysSince: 2, recommendation: 'https://github.com' },
        ],
      },
    };

    const payload = buildDashboardPayload(syncData, [], { todayJournaled: true });

    expect(payload.upsolve.nextProblem).toMatchObject({
      problemKey: 'cf:2070-D',
      title: 'D. Tree Jumps',
      rating: 1600,
    });
    expect(payload.decayAlerts).toHaveLength(2);
    expect(payload.decayAlerts[0].name).toBe('dynamic programming');
    expect(payload.todayJournaled).toBe(true);
  });

  it('builds a 30-day githubActivity contribution series from calendar weeks', () => {
    const todayKey = new Date().toISOString().split('T')[0];
    const yesterdayKey = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    const payload = buildDashboardPayload({
      lastFullSync: '2026-12-20T00:00:00.000Z',
      github: {
        stats: { login: 'parth2711', publicRepos: 12, followers: 14 },
        repos: [{ name: 'devact', stars: 12, language: 'JavaScript', updatedAt: todayKey }],
        calendar: {
          weeks: [
            {
              contributionDays: [
                { date: yesterdayKey, contributionCount: 4 },
                { date: todayKey, contributionCount: 7 },
              ],
            },
          ],
        },
      },
    });

    expect(payload.githubActivity).toBeTruthy();
    expect(payload.githubActivity.daily).toHaveLength(30);
    expect(payload.githubActivity.total30d).toBe(11);
    expect(payload.githubActivity.activeDays30d).toBe(2);
    expect(payload.githubActivity.daily[29]).toEqual({ date: todayKey, count: 7 });
  });
});
