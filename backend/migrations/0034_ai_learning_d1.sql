CREATE TABLE ai_artifacts (
  id TEXT PRIMARY KEY,
  purpose TEXT NOT NULL CHECK(purpose IN ('authoring','tutor','feedback','summary')),
  version_id TEXT REFERENCES learning_unit_versions(id) ON DELETE RESTRICT,
  attempt_id TEXT REFERENCES learning_attempts(id) ON DELETE CASCADE,
  model TEXT,
  prompt_version TEXT,
  input_hash TEXT NOT NULL,
  request_action TEXT,
  reservation_token TEXT,
  output_hash TEXT,
  status TEXT NOT NULL CHECK(status IN ('reserved','success','fallback','error','rejected')),
  latency_ms INTEGER CHECK(latency_ms >= 0),
  tokens_used INTEGER CHECK(tokens_used >= 0),
  error_category TEXT,
  output_json TEXT CHECK(output_json IS NULL OR json_valid(output_json)),
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_ai_learning_attempt ON ai_artifacts(attempt_id,purpose,status);
CREATE TABLE tutor_threads (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL UNIQUE REFERENCES learning_attempts(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE tutor_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES tutor_threads(id) ON DELETE CASCADE,
  artifact_id TEXT NOT NULL REFERENCES ai_artifacts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('user','assistant')),
  text TEXT NOT NULL CHECK(length(text)<=4000),
  safety_status TEXT NOT NULL DEFAULT 'allowed' CHECK(safety_status IN ('allowed','blocked','fallback')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(artifact_id,role)
);
CREATE TABLE learning_ai_quota (
  parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  quota_date TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('authoring','tutor')),
  requests INTEGER NOT NULL DEFAULT 0 CHECK(requests>=0),
  PRIMARY KEY(parent_id,quota_date,purpose)
);
