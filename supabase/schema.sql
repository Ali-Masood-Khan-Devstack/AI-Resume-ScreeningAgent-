-- AspireXRecruiter Cloud Schema (PostgreSQL / Supabase / Neon)
-- Run this migration when connecting a production Postgres database.

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  location TEXT NOT NULL,
  description TEXT NOT NULL,
  required_skills JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  candidate_name TEXT NOT NULL,
  email TEXT NOT NULL,
  cv_text TEXT NOT NULL,
  cv_file_url TEXT,
  parsed_cv JSONB NOT NULL,
  transcript JSONB NOT NULL DEFAULT '[]',
  code_submission JSONB,
  proctoring JSONB NOT NULL,
  evaluation JSONB,
  status TEXT NOT NULL CHECK (status IN ('cv_screened', 'interviewing', 'shortlisted', 'flagged')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS team_reviews (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  vote TEXT NOT NULL CHECK (vote IN ('strong_yes', 'yes', 'no')),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert_logs (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  candidate_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('slack', 'email', 'in-app')),
  trigger_reason TEXT NOT NULL,
  summary TEXT NOT NULL,
  delivered BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
