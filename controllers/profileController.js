const { pool } = require('../config/db');
const { fetchAndAnalyzeProfile } = require('../services/githubService');

/**
 * POST /api/profiles/analyze
 * Fetches a GitHub profile, computes insights, and stores them in MySQL.
 * If the profile already exists, it is refreshed (upsert).
 */
async function analyzeProfile(req, res, next) {
  try {
    const { username } = req.body;
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: 'Field "username" (string) is required in request body' });
    }

    const insights = await fetchAndAnalyzeProfile(username.trim());

    const sql = `
      INSERT INTO profiles
        (github_username, name, bio, company, location,
         public_repos, followers, following,
         total_stars, total_forks, top_language,
         avatar_url, profile_url, github_created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name             = VALUES(name),
        bio              = VALUES(bio),
        company          = VALUES(company),
        location         = VALUES(location),
        public_repos     = VALUES(public_repos),
        followers        = VALUES(followers),
        following        = VALUES(following),
        total_stars      = VALUES(total_stars),
        total_forks      = VALUES(total_forks),
        top_language     = VALUES(top_language),
        avatar_url       = VALUES(avatar_url),
        profile_url      = VALUES(profile_url),
        github_created_at = VALUES(github_created_at)
    `;
    const values = [
      insights.github_username, insights.name, insights.bio, insights.company, insights.location,
      insights.public_repos, insights.followers, insights.following,
      insights.total_stars, insights.total_forks, insights.top_language,
      insights.avatar_url, insights.profile_url, insights.github_created_at
    ];

    await pool.query(sql, values);

    const [rows] = await pool.query(
      'SELECT * FROM profiles WHERE github_username = ?',
      [insights.github_username]
    );

    return res.status(201).json({
      message: 'Profile analyzed and stored successfully',
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/profiles
 * Returns all stored analyzed profiles, most recent first.
 */
async function listProfiles(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM profiles ORDER BY analyzed_at DESC'
    );
    return res.json({ count: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/profiles/:username
 * Returns a single analyzed profile by GitHub username.
 */
async function getProfile(req, res, next) {
  try {
    const { username } = req.params;
    const [rows] = await pool.query(
      'SELECT * FROM profiles WHERE github_username = ?',
      [username]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: `No analyzed profile found for '${username}'` });
    }
    return res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/profiles/:username
 * Bonus endpoint — useful for testing and good interview talking point.
 */
async function deleteProfile(req, res, next) {
  try {
    const { username } = req.params;
    const [result] = await pool.query(
      'DELETE FROM profiles WHERE github_username = ?',
      [username]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: `No profile found for '${username}'` });
    }
    return res.json({ message: `Profile '${username}' deleted` });
  } catch (err) {
    next(err);
  }
}

module.exports = { analyzeProfile, listProfiles, getProfile, deleteProfile };
