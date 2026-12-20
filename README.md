# DevAct

DevAct is a centralized developer analytics platform that aggregates activity from GitHub, competitive programming platforms, coding timers, and package registries into a unified workspace.

Live Deployment: [devact.vercel.app](https://devact.vercel.app)

Recommended GitHub Topics: `developer-tools`, `activity-tracker`, `react`, `github-api`, `competitive-programming`, `mern`

---

## Architecture Overview

DevAct is organized as an **npm workspaces monorepo** (`"workspaces": ["client", "server"]`) with a serverless routing layer for Vercel:

1. **Frontend Workspace (`client/`):** A React 19 + Vite single-page application communicating with `/api/*` via Axios (cookie-authenticated JWT sessions with Vite dev proxy forwarding to port `5000`). Interactive visualizations use Recharts, Motion, Three.js (managed as an npm dependency), and custom micro-interaction components.
2. **Backend Core (`server/`):** An Express 4 + Mongoose 8 REST service that authenticates users (local email/password and GitHub OAuth 2.0 via Passport), encrypts personal third-party keys/tokens with AES-256-CBC, caches aggregated data in MongoDB (`SyncData`), and records longitudinal `DailySnapshot` documents.
3. **Serverless Entrypoints (`api/`):** Thin Vercel wrappers (`api/index.js` for the main Express API and `api/cron/sync.js` for scheduled batch synchronization) that bundle `server/**` without duplicating business logic.

---

## How Cron Sync Interacts with the Client

Background synchronization keeps the UI fast without blocking page loads on external API rate limits:

1. **Scheduled Trigger:** In production, `.github/workflows/sync-cron.yml` triggers `POST /api/cron/sync` every 3 hours using `Authorization: Bearer $CRON_SECRET`. Locally, `server/cron/` runs scheduled jobs via `node-cron`.
2. **Bounded Batch Aggregation:** `api/cron/sync.js` connects to MongoDB and calls `syncAllUsers()` (`server/services/sync.service.js`), skipping users synced recently and processing remaining users in bounded batches across GitHub, Codeforces, LeetCode, WakaTime, Stack Overflow, npm, and PyPI.
3. **Snapshot & Decay Storage:** Each run updates `SyncData`, appends a `DailySnapshot` entry for trend charts, and recomputes `skillDecay` rankings.
4. **Client Read & Manual Refresh:** The client `/dashboard` reads pre-computed telemetry from `GET /api/dashboard`, `GET /api/snapshots`, and `GET /api/sync/status`. Users can trigger `POST /api/sync/now` at most once per 5-minute cooldown window; the API returns `cooldownRemainingSeconds` and `resetAt` timestamps so the client displays a live reset countdown.

---

## Features

### Activity and Version Control
- **GitHub Metrics:** Tracks daily contribution velocity (7/14/30-day contributions & stars history), yearly contribution calendar, pull requests, and repository metrics.
- **Repository Visualizer:** Interactive wheel selector, 52-week commit area chart, language distribution, file tree explorer, and Gemini-powered architecture review with multi-model fallback.
- **WakaTime Metrics:** Rolling 7-day coding duration and language breakdown using encrypted API keys.

### Competitive Programming & Upsolving
- **Multi-Platform Ratings:** Live contest ratings, peak ranks, and difficulty distributions across Codeforces and LeetCode.
- **Smart Upsolve Queue & AI Hints:** Automatically imports unsolved Codeforces and LeetCode attempts (excluding already-solved problems), supports custom problem entries, progressive 3-level Gemini AI hints (Direction, Key Insight & Verdict Fix, Algorithm Blueprint), post-mortem notes, recurring mistake tags, and spaced-repetition scheduling (`1d / 3d / 7d / 14d`).
- **Contest Calendar:** Upcoming round countdowns with registration links and 1-click Google Calendar export from the dashboard.

### Productivity, Analytics & Spatial Workspace
- **Action Engine & Focus Sprint Timer:** Dashboard surfaces prioritized next actions (due upsolves, decaying skills, next contest) alongside a persistent `15m / 25m / 45m` Focus Sprint timer and quick engineering log that appends straight to today's journal.
- **Interactive Telemetry:** Scrubbable activity ribbons, radial footprint breakdowns, spring-physics goal target sliders, swipeable goal rows, and zoomable coding streaks.
- **Skill Decay & Shadow Mode:** Highlights rusty languages/tags and exposes dormant repositories or inactivity streaks.
- **3D Cube Workspace & Public Profiles:** Interactive Three.js 3D grid cube backdrop with cursor parallax and wall-pinned scroll physics on `/dashboard` and shareable read-only profiles at `/u/:username`, plus searchable Markdown engineering logs.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router 7, Three.js, Recharts, Motion, Axios, Lucide React
- **Backend:** Node.js, Express 4, Mongoose 8, Passport (GitHub OAuth 2.0), JWT, Helmet, express-rate-limit, node-cron
- **Database & Hosting:** MongoDB Atlas, Vercel Serverless Functions
- **Testing & CI:** Vitest, Supertest, ESLint, GitHub Actions

---

## Project Structure

```text
devact/
├── .github/workflows/      # CI tests/build and 3-hour cron sync workflows
├── api/                    # Vercel serverless wrappers (index.js, cron/sync.js)
├── client/                 # Frontend workspace (React + Vite)
├── server/                 # Backend workspace (Express + Mongoose + services)
├── tests/                  # Vitest automated unit & integration tests
├── .env.example            # Root environment variable template
├── package.json            # Monorepo workspace root & orchestrator scripts
└── vercel.json             # Vercel routes and serverless function config
```

---

## Getting Started

### Prerequisites
- **Node.js** >= 18.0.0
- **npm** >= 9.0.0 (with npm workspaces support)
- **MongoDB** database (local instance or MongoDB Atlas cluster)

### Local Installation & Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/parth2711/devact.git
   cd devact
   ```

2. Create your environment file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Fill in required variables (`MONGO_URI`, `JWT_SECRET`, `SESSION_SECRET`, `ENCRYPTION_KEY`, `FRONTEND_URL`). See `.env.example` for optional tokens (`GITHUB_TOKEN`, `GEMINI_API_KEY`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `CRON_SECRET`).

3. Install dependencies across all workspaces (`client` and `server`) from the root directory:
   ```bash
   npm install
   ```

4. Start both development servers concurrently:
   ```bash
   npm run dev
   ```
   The frontend runs at `http://localhost:5173` and the backend API runs at `http://localhost:5000`.

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Express server port |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `production`, `test`) |
| `MONGO_URI` | Yes | None | MongoDB connection string |
| `JWT_SECRET` | Yes | None | Secret key used to sign JWT auth cookies |
| `JWT_EXPIRE` | No | `7d` | Expiration duration for issued JWTs |
| `SESSION_SECRET` | Yes | None | Secret key used for Express session middleware |
| `ENCRYPTION_KEY` | Yes | None | 32-character key for AES-256-CBC token encryption |
| `FRONTEND_URL` | Yes | `http://localhost:5173` | Allowed origin for CORS and OAuth redirects |
| `GITHUB_TOKEN` | No | None | Personal Access Token raising GitHub limit from 60 to 5,000 req/hr |
| `GITHUB_CLIENT_ID` | No | None | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | No | None | GitHub OAuth App client secret |
| `GITHUB_CALLBACK_URL` | No | `http://localhost:5000/api/auth/github/callback` | Callback URL registered in GitHub OAuth App |
| `GEMINI_API_KEY` | No | None | Google Gemini API key for repository architecture review and progressive upsolve hints |
| `CRON_SECRET` | No | None | Bearer token required by `/api/cron/sync` |

---

## Available Root Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `concurrently "npm run server" "npm run client"` | Starts server and client workspaces together |
| `npm run server` | `npm run dev --workspace=server` | Starts Express backend with nodemon |
| `npm run client` | `npm run dev --workspace=client` | Starts Vite dev server |
| `npm run build` | `npm run build --workspace=client` | Builds production frontend bundle |
| `npm run lint` | `npm run lint --workspace=client` | Runs ESLint across `client/src` |
| `npm test` | `vitest run` | Runs all unit and integration suites in `tests/` |
| `npm run vercel-build` | `npm run build --workspace=client` | Production build command used by Vercel |

---

## Contributing & Testing

1. Create a feature branch from `development`.
2. Ensure tests and production build pass before opening a pull request:
   ```bash
   npm test
   npm run build
   ```

## License

Licensed under the [MIT License](LICENSE).
