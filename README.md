# GitHub Profile Analyzer API

A backend REST API that analyzes a GitHub user's public profile and stores useful insights in a MySQL database. Built with Node.js + Express + MySQL.

> Submitted as part of the Educase India Junior Node.js Developer assignment.

---

## Tech Stack

- **Runtime:** Node.js (>= 18)
- **Framework:** Express.js
- **Database:** MySQL (via `mysql2/promise` connection pool)
- **Third-party API:** GitHub REST API v3
- **HTTP client:** Axios
- **Config:** dotenv

---

## Features

- Fetches public profile data from GitHub by username
- Computes useful insights from a user's repositories:
  - Total stars across all owned repos
  - Total forks across all owned repos
  - Most-used programming language
  - Public repo / followers / following counts
- Persists analyzed profiles in MySQL (upsert — re-analyzing refreshes the record)
- REST API to list all stored profiles or fetch one by username
- Bonus: delete endpoint for cleanup
- Connection pooling, graceful error handling, parameterized queries (SQL-injection safe)

---

## API Endpoints

Base URL (local): `http://localhost:3000`

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| GET | `/` | Health check + endpoint list | — |
| POST | `/api/profiles/analyze` | Fetch + analyze a GitHub user, store insights | `{ "username": "torvalds" }` |
| GET | `/api/profiles` | List all stored analyzed profiles | — |
| GET | `/api/profiles/:username` | Fetch one stored profile | — |
| DELETE | `/api/profiles/:username` | Remove a stored profile | — |

### Example: Analyze a profile

```bash
curl -X POST http://localhost:3000/api/profiles/analyze \
  -H "Content-Type: application/json" \
  -d '{"username": "torvalds"}'
```

Response:
```json
{
  "message": "Profile analyzed and stored successfully",
  "data": {
    "id": 1,
    "github_username": "torvalds",
    "name": "Linus Torvalds",
    "public_repos": 7,
    "followers": 200000,
    "total_stars": 180000,
    "top_language": "C",
    "...": "..."
  }
}
```

---

## Database Schema

```sql
CREATE TABLE profiles (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  github_username   VARCHAR(100) UNIQUE NOT NULL,
  name              VARCHAR(255),
  bio               TEXT,
  company           VARCHAR(255),
  location          VARCHAR(255),
  public_repos      INT DEFAULT 0,
  followers         INT DEFAULT 0,
  following         INT DEFAULT 0,
  total_stars       INT DEFAULT 0,
  total_forks       INT DEFAULT 0,
  top_language      VARCHAR(50),
  avatar_url        VARCHAR(500),
  profile_url       VARCHAR(500),
  github_created_at DATETIME,
  analyzed_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (github_username),
  INDEX idx_analyzed_at (analyzed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

The schema is auto-created on server start via `initDb()` in `config/db.js` — no manual migration step needed.

---

## Project Structure

```
github-profile-analyzer/
├── server.js                       # Entry point
├── config/
│   └── db.js                       # MySQL pool + schema init
├── routes/
│   └── profiles.js                 # Express router
├── controllers/
│   └── profileController.js        # Request handlers
├── services/
│   └── githubService.js            # GitHub API + insight computation
├── postman/
│   └── GitHub-Profile-Analyzer.postman_collection.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Clean layered separation: routes → controllers → services → DB.

---

## Setup (Local)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/github-profile-analyzer.git
cd github-profile-analyzer
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in your MySQL credentials:

```bash
cp .env.example .env
```

```
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=github_analyzer
DB_SSL=false
GITHUB_TOKEN=     # optional, raises rate limit from 60/hr to 5000/hr
```

Create the database first:
```sql
CREATE DATABASE github_analyzer;
```

### 3. Run

```bash
npm start
# or for dev with auto-reload:
npm run dev
```

Server starts on `http://localhost:3000`.

---

## Deployment

The live API is hosted on **Render** with MySQL hosted on **Aiven**.

**Live URL:** https://github-profile-analyzer-jngp.onrender.com

### Render config
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: copy from `.env.example` and set values

---

## Improvements Added Beyond the Base Spec

- Upsert behavior on `/analyze` (re-analyzing refreshes data instead of erroring)
- Extra insights computed: `total_stars`, `total_forks`, `top_language`
- Indexed columns for faster lookups at scale
- Graceful 404 / 429 handling for GitHub API errors
- Connection pooling instead of per-request connections
- Optional GitHub token support for higher rate limits
- DELETE endpoint for cleanup
- SSL support for cloud MySQL providers

---

## Author

Lavanya — B.Tech CSE, 2026
