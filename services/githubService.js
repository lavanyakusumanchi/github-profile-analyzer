const axios = require('axios');

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Build request headers. Uses optional GITHUB_TOKEN to raise rate limit
 * from 60 to 5000 requests/hour.
 */
function getHeaders() {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'github-profile-analyzer'
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

/**
 * Fetch a user's public profile + repos and compute useful insights.
 * Returns an object ready to be persisted to MySQL.
 */
async function fetchAndAnalyzeProfile(username) {
  const headers = getHeaders();

  let userRes, reposRes;
  try {
    [userRes, reposRes] = await Promise.all([
      axios.get(`${GITHUB_API_BASE}/users/${username}`, { headers }),
      axios.get(`${GITHUB_API_BASE}/users/${username}/repos`, {
        headers,
        params: { per_page: 100, sort: 'updated', type: 'owner' }
      })
    ]);
  } catch (err) {
    if (err.response?.status === 404) {
      const e = new Error(`GitHub user '${username}' not found`);
      e.status = 404;
      throw e;
    }
    if (err.response?.status === 403) {
      const e = new Error('GitHub API rate limit exceeded. Add GITHUB_TOKEN to env vars.');
      e.status = 429;
      throw e;
    }
    throw err;
  }

  const user = userRes.data;
  const repos = reposRes.data;

  // ---- Compute insights ----
  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  // Most-used language across owned repos
  const languageCount = {};
  for (const r of repos) {
    if (r.language) {
      languageCount[r.language] = (languageCount[r.language] || 0) + 1;
    }
  }
  const topLanguage =
    Object.entries(languageCount).sort(([, a], [, b]) => b - a)[0]?.[0] || null;

  return {
    github_username: user.login,
    name: user.name,
    bio: user.bio,
    company: user.company,
    location: user.location,
    public_repos: user.public_repos,
    followers: user.followers,
    following: user.following,
    total_stars: totalStars,
    total_forks: totalForks,
    top_language: topLanguage,
    avatar_url: user.avatar_url,
    profile_url: user.html_url,
    github_created_at: new Date(user.created_at)
  };
}

module.exports = { fetchAndAnalyzeProfile };
