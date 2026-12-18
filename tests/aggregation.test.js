import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { buildDashboardPayload } = require('../server/controllers/dashboard.controller');
const { getCooldownMeta, SYNC_COOLDOWN_MS } = require('../server/controllers/sync.controller');
const { computeSkillDecay } = require('../server/services/sync.service');

describe('Data Aggregation & Transformation Utilities', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('buildDashboardPayload', () => {
    it('aggregates stars, deduplicates top 5 languages, and shapes judge stats cleanly', () => {
      const syncDoc = {
        lastFullSync: '2026-12-18T12:00:00.000Z',
        github: {
          stats: { login: 'parth2711', publicRepos: 14, followers: 22 },
          repos: [
            { name: 'repo-a', language: 'JavaScript', stars: 10, updatedAt: '2026-12-18T00:00:00Z' },
            { name: 'repo-b', language: 'TypeScript', stars: 4, updatedAt: '2026-12-15T00:00:00Z' },
            { name: 'repo-c', language: 'JavaScript', stars: 2, updatedAt: '2026-12-10T00:00:00Z' },
            { name: 'repo-d', language: 'Python', stars: 1, updatedAt: '2026-12-08T00:00:00Z' },
            { name: 'repo-e', language: 'Go', stars: 0, updatedAt: '2026-12-05T00:00:00Z' },
            { name: 'repo-f', language: 'Rust', stars: 3, updatedAt: '2026-12-01T00:00:00Z' },
            { name: 'repo-g', language: 'CSS', stars: 0, updatedAt: '2026-11-28T00:00:00Z' },
          ],
          calendar: {
            weeks: [
              {
                contributionDays: [
                  { contributionCount: 2 },
                  { contributionCount: 0 },
                  { contributionCount: 0 },
                  { contributionCount: 0 },
                  { contributionCount: 1 },
                ],
              },
            ],
          },
        },
        codeforces: {
          userInfo: { handle: 'parth_cf', rating: 1320, maxRating: 1410, rank: 'pupil' },
        },
        leetcode: {
          stats: {
            username: 'parth_lc',
            solved: { all: 185, easy: 90, medium: 75, hard: 20 },
            ranking: 210440,
          },
          recentSubmissions: [
            { title: 'Two Sum', status: 'Accepted' },
            { title: 'Word Ladder', status: 'Wrong Answer' },
            { title: 'Burst Balloons', status: 'Time Limit Exceeded' },
          ],
        },
        wakatime: { totalSeconds: 14400 },
        stackoverflow: { reputation: 450 },
        packages: { npm: [{ name: 'pkg-a', weeklyDownloads: 120 }], pypi: [] },
      };

      const payload = buildDashboardPayload(syncDoc);

      expect(payload.github).toEqual({
        username: 'parth2711',
        repos: 14,
        followers: 22,
        totalStars: 20,
        topLanguages: ['JavaScript', 'TypeScript', 'Python', 'Go', 'Rust'],
      });
      expect(payload.codeforces).toEqual({
        handle: 'parth_cf',
        rating: 1320,
        maxRating: 1410,
        rank: 'pupil',
      });
      expect(payload.leetcode).toEqual({
        username: 'parth_lc',
        totalSolved: 185,
        easy: 90,
        medium: 75,
        hard: 20,
        ranking: 210440,
      });
      expect(payload.wakatime).toEqual({ totalSeconds: 14400 });
      expect(payload.stackoverflow).toEqual({ reputation: 450 });
      expect(payload.packages.npm).toHaveLength(1);
      expect(payload.shadow.longestZeroStreak).toBe(3);
      expect(payload.shadow.oldestRepo.name).toBe('repo-g');
      expect(payload.shadow.lcStruggle).toBe(2);
    });

    it('returns safe empty fields when optional platform sections are missing', () => {
      const payload = buildDashboardPayload({ lastFullSync: null });

      expect(payload.github).toBeNull();
      expect(payload.codeforces).toBeNull();
      expect(payload.leetcode).toBeNull();
      expect(payload.wakatime).toBeNull();
      expect(payload.stackoverflow).toBeNull();
      expect(payload.packages).toBeNull();
      expect(payload.shadow).toEqual({ longestZeroStreak: 0, oldestRepo: null, lcStruggle: 0 });
    });
  });

  describe('computeSkillDecay', () => {
    it('normalizes languages, keeps most recent activity timestamp, and sorts stalest first', () => {
      const now = new Date('2026-12-18T00:00:00.000Z');
      const syncDoc = {
        github: {
          repos: [{ language: 'Python', updatedAt: '2026-12-08T00:00:00.000Z' }], // 10d ago
        },
        leetcode: {
          recentSubmissions: [
            { lang: 'python3', submittedAt: '2026-12-16T00:00:00.000Z' }, // 2d ago -> updates Python
            { lang: 'cpp', submittedAt: '2026-11-18T00:00:00.000Z' }, // 30d ago -> C++
          ],
        },
        codeforces: {
          submissions: [
            {
              time: Math.floor(new Date('2026-10-19T00:00:00.000Z').getTime() / 1000), // 60d ago
              problem: { tags: ['dp', 'graphs'] },
            },
          ],
        },
      };

      const items = computeSkillDecay(syncDoc, now);

      expect(items.map((item) => [item.name, item.type, item.daysSince])).toEqual([
        ['dp', 'tag', 60],
        ['graphs', 'tag', 60],
        ['C++', 'language', 30],
        ['Python', 'language', 2],
      ]);
      expect(items[0].recommendation).toContain('codeforces.com/problemset?tags=dp');
      expect(items[2].recommendation).toContain('language:C%2B%2B');
    });
  });

  describe('getCooldownMeta', () => {
    it('returns remaining seconds and ISO reset timestamp when inside cooldown window', () => {
      vi.useFakeTimers();
      const base = new Date('2026-12-18T12:00:00.000Z');
      vi.setSystemTime(new Date(base.getTime() + 90 * 1000)); // 90s elapsed of 300s

      const meta = getCooldownMeta(base.toISOString());

      expect(meta.cooldownRemainingSeconds).toBe(SYNC_COOLDOWN_MS / 1000 - 90);
      expect(meta.resetAt).toBe(new Date(base.getTime() + SYNC_COOLDOWN_MS).toISOString());
    });

    it('returns zero remaining and null resetAt after cooldown expires', () => {
      vi.useFakeTimers();
      const base = new Date('2026-12-18T12:00:00.000Z');
      vi.setSystemTime(new Date(base.getTime() + SYNC_COOLDOWN_MS + 1000));

      const meta = getCooldownMeta(base.toISOString());

      expect(meta).toEqual({ cooldownRemainingSeconds: 0, resetAt: null });
    });
  });
});
