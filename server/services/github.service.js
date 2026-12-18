const GITHUB_API = 'https://api.github.com';

function resolveGithubToken(user) {
  return user?.getDecryptedGithubToken?.() || process.env.GITHUB_TOKEN || null;
}

/**
 * Make an authenticated request to the GitHub API, falling back gracefully
 * if a stale user OAuth token returns 401.
 */
async function githubFetch(endpoint, token) {
  const attempt = async (authToken) => {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'DevAct',
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return fetch(`${GITHUB_API}${endpoint}`, { headers });
  };

  let res = await attempt(token);

  if ((res.status === 401 || res.status === 403) && token) {
    const serverToken = process.env.GITHUB_TOKEN;
    if (serverToken && serverToken !== token) {
      res = await attempt(serverToken);
    }
    if (res.status === 401 || res.status === 403) {
      res = await attempt(null);
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || `GitHub API error: ${res.status}`);
  }

  return res.json();
}

/**
 * Get public repos for a user, sorted by most recently pushed.
 */
async function getUserRepos(username, token) {
  const repos = await githubFetch(
    `/users/${username}/repos?sort=pushed&per_page=30&type=owner`,
    token
  );

  return repos.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    url: repo.html_url,
    updatedAt: repo.pushed_at,
    isPrivate: repo.private,
  }));
}

/**
 * Get recent public events (commits, PRs, issues, etc.) for a user.
 */
async function getUserActivity(username, token) {
  const events = await githubFetch(
    `/users/${username}/events/public?per_page=30`,
    token
  );

  return events.map((event) => ({
    id: event.id,
    type: event.type,
    repo: event.repo.name,
    createdAt: event.created_at,
    payload: formatPayload(event),
  }));
}

/**
 * Get basic profile stats for a GitHub user.
 */
async function getUserStats(username, token) {
  const user = await githubFetch(`/users/${username}`, token);

  return {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    profileUrl: user.html_url,
    createdAt: user.created_at,
  };
}

/**
 * Format event payload into a human-readable summary.
 */
function formatPayload(event) {
  switch (event.type) {
    case 'PushEvent':
      return {
        action: 'pushed',
        commits: event.payload.commits?.length || 0,
        branch: event.payload.ref?.replace('refs/heads/', ''),
      };
    case 'PullRequestEvent':
      return {
        action: event.payload.action,
        title: event.payload.pull_request?.title,
        number: event.payload.pull_request?.number,
      };
    case 'IssuesEvent':
      return {
        action: event.payload.action,
        title: event.payload.issue?.title,
        number: event.payload.issue?.number,
      };
    case 'CreateEvent':
      return {
        action: 'created',
        refType: event.payload.ref_type,
        ref: event.payload.ref,
      };
    case 'WatchEvent':
      return { action: 'starred' };
    case 'ForkEvent':
      return { action: 'forked', forkee: event.payload.forkee?.full_name };
    default:
      return { action: event.type.replace('Event', '').toLowerCase() };
  }
}

/**
 * Get contribution calendar (last 52 weeks) via GitHub GraphQL API.
 * Requires a GitHub token with read:user scope.
 */
async function getContributionCalendar(username, token) {
  const tokensToTry = [...new Set([token, process.env.GITHUB_TOKEN].filter(Boolean))];
  if (tokensToTry.length === 0) return null;

  const query = `
    query($username: String!) {
      user(login: $username) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;

  for (const authToken of tokensToTry) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
        'User-Agent': 'DevAct',
      },
      body: JSON.stringify({ query, variables: { username } }),
    });

    if (!res.ok) continue;

    const data = await res.json();
    const calendar = data.data?.user?.contributionsCollection?.contributionCalendar;
    if (calendar) {
      return {
        totalContributions: calendar.totalContributions,
        weeks: calendar.weeks,
      };
    }
  }

  return null;
}

module.exports = { getUserRepos, getUserActivity, getUserStats, getContributionCalendar, resolveGithubToken, githubFetch };