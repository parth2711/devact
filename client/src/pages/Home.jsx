import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DriftWall from '../components/reactbits/DriftWall';
import CursorGrid from '../components/reactbits/CursorGrid';
import SplitText from '../components/reactbits/SplitText';
import DecryptedText from '../components/reactbits/DecryptedText';
import RubberSegment from '../components/reactbits/RubberSegment';
import BorderGlow from '../components/reactbits/BorderGlow';
import SpecularButton from '../components/reactbits/SpecularButton';
import Magnet from '../components/reactbits/Magnet';
import Stepper, { Step } from '../components/reactbits/Stepper';
import './Home.css';

const PLATFORMS = [
  {
    key: 'github',
    label: 'GitHub',
    summary: 'Synchronizes repository counts, stargazers, contribution calendars, and recent event streams through the GitHub REST and GraphQL APIs.',
    fields: [
      ['Repository telemetry', 'Commits, pull requests, and language bytes'],
      ['Contribution calendar', 'Daily activity history over the trailing year'],
      ['Repository analysis', 'File tree explorer and Gemini architecture feedback'],
    ],
  },
  {
    key: 'cp',
    label: 'Competitive Programming',
    summary: 'Pulls contest ratings, rank tiers, and recent submission verdicts from Codeforces and LeetCode into a single review workflow.',
    fields: [
      ['Codeforces', 'Rating history, contest rank changes, and submissions'],
      ['LeetCode', 'Difficulty distribution, ranking, and recent attempts'],
      ['Practice review', 'Unsolved attempts paired with direct editorial links'],
    ],
  },
  {
    key: 'time',
    label: 'Coding Time & Packages',
    summary: 'Tracks rolling weekly editor hours via encrypted WakaTime tokens alongside Stack Overflow reputation and npm/PyPI package downloads.',
    fields: [
      ['WakaTime', 'Rolling 7-day duration and per-language breakdowns'],
      ['Stack Overflow', 'Reputation, badge counts, and top-voted answers'],
      ['Open source', 'Weekly download tracking for npm and PyPI packages'],
    ],
  },
];

const CAPABILITIES = [
  {
    title: 'Daily historical snapshots',
    body: 'Scheduled background synchronization records daily snapshots so you can inspect 7-day, 14-day, and 30-day changes across GitHub stars, ratings, and solved counts.',
  },
  {
    title: 'Skill decay monitoring',
    body: 'Identifies programming languages and algorithmic tags that have gone untouched for more than 10 days and surfaces direct practice recommendations.',
  },
  {
    title: 'Contest calendar and developer journal',
    body: 'Aggregates upcoming Codeforces and LeetCode contests with countdowns alongside a daily engineering journal for notes, tags, and session logs.',
  },
  {
    title: 'Shareable public developer profile',
    body: 'Publish a read-only summary at /u/username containing your verified handles, coding streaks, languages, and open-source package statistics.',
  },
];

const WORKFLOW = [
  [
    'Connect your developer handles',
    'Add your GitHub username, Codeforces handle, LeetCode username, or WakaTime API key in profile settings. Third-party API keys are encrypted at rest with AES-256-CBC.',
  ],
  [
    'Run scheduled or manual synchronization',
    'DevAct fetches data from each configured provider, stores daily metric snapshots in MongoDB, and updates your workspace charts and practice queues.',
  ],
  [
    'Review repositories, contests, and daily goals',
    'Inspect individual repository file trees, review unsolved algorithmic attempts with editorial links, and track daily coding targets from your dashboard.',
  ],
];

const WALL_ITEMS = [
  { image: '/previews/github.svg', title: 'GitHub Activity', route: '/github' },
  { image: '/previews/cp.svg', title: 'Competitive Programming', route: '/cp' },
  { image: '/previews/repos.svg', title: 'Repository Visualizer', route: '/repos' },
  { image: '/previews/practice.svg', title: 'Practice Review', route: '/practice' },
  { image: '/previews/contests.svg', title: 'Contest Calendar', route: '/contests' },
  { image: '/previews/journal.svg', title: 'Developer Journal', route: '/journal' },
  { image: '/previews/decay.svg', title: 'Skill Decay Monitor', route: '/cp' },
  { image: '/previews/profile.svg', title: 'Public Developer Profile', route: '/profile' },
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedPlatform, setSelectedPlatform] = useState(PLATFORMS[0].key);

  const platform = PLATFORMS.find((item) => item.key === selectedPlatform) || PLATFORMS[0];
  const segmentItems = PLATFORMS.map((item) => ({ value: item.key, label: item.label }));

  return (
    <div className="landing">
      <div className="landing-hero-stage">
        <CursorGrid
          cellSize={46}
          color="#3b82f6"
          gridColor="#27272a"
          gridOpacity={0.28}
          fillOpacity={0.07}
          radius={180}
          edgeFade={0.28}
          spotlight={0.5}
          clickPulse
        >
          <section className="landing-section landing-hero" aria-label="Workspace overview">
            <div>
              <SplitText
                text="Aggregate your engineering work and competitive programming in one workspace."
                tag="h1"
                className="landing-hero-title"
                splitType="words"
                trigger="load"
                duration={0.42}
                delay={18}
                from={{ opacity: 0.15, y: 12 }}
                textAlign="left"
                hoverEffect="bump"
                mask
              />
              <p className="landing-lede">
                DevAct connects GitHub repositories, Codeforces and LeetCode progress, WakaTime coding hours, and open-source package statistics into structured trackers and historical snapshots.
              </p>
              <div className="landing-actions">
                <Magnet padding={40} magnetStrength={1.8}>
                  <SpecularButton
                    type="button"
                    size="md"
                    onClick={() => navigate(user ? '/dashboard' : '/register')}
                    autoAnimate
                  >
                    {user ? 'Open workspace' : 'Create workspace'}
                  </SpecularButton>
                </Magnet>
                <a className="btn btn-secondary" href="#workflow">
                  How it works
                </a>
              </div>
            </div>

            <BorderGlow
              borderRadius={10}
              glowIntensity={0.45}
              fillOpacity={0.12}
            >
              <div className="landing-inspector" aria-label="Supported platform integrations">
                <div className="inspector-segment-wrap">
                  <RubberSegment
                    items={segmentItems}
                    value={selectedPlatform}
                    onChange={setSelectedPlatform}
                    size="sm"
                    equalSlots={false}
                    ariaLabel="Platform capabilities"
                  />
                </div>
                <div className="inspector-body" role="tabpanel">
                  <h2>
                    <DecryptedText
                      key={platform.key}
                      text={platform.label}
                      animateOn="hover"
                      effect="scramble"
                      speed={32}
                    />
                  </h2>
                  <p>{platform.summary}</p>
                  <ul className="inspector-fields">
                    {platform.fields.map(([label, detail]) => (
                      <li key={label}>
                        <span>{label}</span>
                        <code>{detail}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </BorderGlow>
          </section>
        </CursorGrid>
      </div>

      <section className="landing-section" aria-labelledby="modules-wall-title">
        <div className="section-head">
          <h2 id="modules-wall-title">Workspace modules at a glance</h2>
          <p>
            Hover any panel to pause its column and inspect the workspace views included with your account.
          </p>
        </div>
        <div className="landing-wall-frame">
          <DriftWall
            items={WALL_ITEMS}
            columns={4}
            tileWidth={230}
            tileHeight={150}
            gap={18}
            radius={10}
            tilt={14}
            turn={-12}
            perspective={1200}
            depth={100}
            speed={30}
            direction="up"
            variance={0.4}
            parallax={0.5}
            pauseOnHover
            lift={56}
            fade={0.35}
            dim={0.78}
            overlayColor="#09090b"
            onTileClick={(item) => navigate(user ? item.route : '/preview/workspace')}
          />
        </div>
      </section>

      <section className="landing-section" aria-labelledby="capabilities-title">
        <div className="section-head">
          <h2 id="capabilities-title">Structured tracking across every source</h2>
          <p>
            Every module pulls directly from platform APIs and organizes your activity into focused views without clutter.
          </p>
        </div>
        <BorderGlow borderRadius={10} glowIntensity={0.32} fillOpacity={0.08}>
          <div className="capability-matrix" style={{ borderTop: 'none', borderLeft: 'none', overflow: 'hidden', borderRadius: '9px' }}>
            {CAPABILITIES.map((item) => (
              <div key={item.title} className="capability-row">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </BorderGlow>
      </section>

      <section className="landing-section workflow-grid" id="workflow" aria-labelledby="workflow-title">
        <div className="workflow-copy">
          <h2 id="workflow-title">How synchronization works</h2>
          <p>
            Configure your accounts once and inspect your coding history, unsolved problems, and repository metrics from a single dashboard.
          </p>
        </div>
        <div className="workflow-stepper-wrap">
          <Stepper
            theme="dark"
            width="100%"
            orientation="horizontal"
            indicator="bars"
            radius={10}
            accentColor="#3b82f6"
            backButtonText="Back"
            nextButtonText="Continue"
            completeButtonText="Ready"
            completedContent={
              <div style={{ padding: '0.5rem 0' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.4rem' }}>Workspace synchronization configured</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: 1.55 }}>
                  Open your workspace or inspect the interactive preview to see how synced repositories, contests, and daily targets fit together.
                </p>
                <Link className="btn btn-primary" to={user ? '/dashboard' : '/preview/workspace'}>
                  {user ? 'Open dashboard' : 'Preview workspace'}
                </Link>
              </div>
            }
          >
            {WORKFLOW.map(([title, body]) => (
              <Step key={title} title={title}>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  {body}
                </p>
              </Step>
            ))}
          </Stepper>
        </div>
      </section>

      <section className="landing-section landing-cta">
        <div>
          <h2>Start organizing your developer activity</h2>
          <p>
            Inspect the workspace layout or create an account to connect your GitHub, Codeforces, and LeetCode handles.
          </p>
        </div>
        <div className="landing-actions">
          <Magnet padding={40} magnetStrength={1.8}>
            <SpecularButton
              type="button"
              size="md"
              onClick={() => navigate(user ? '/dashboard' : '/preview/workspace')}
            >
              {user ? 'Open dashboard' : 'Preview workspace'}
            </SpecularButton>
          </Magnet>
        </div>
      </section>
    </div>
  );
}
