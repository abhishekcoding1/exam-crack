CREATE TABLE IF NOT EXISTS learners (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  name VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_login_at DATETIME(3) NULL,
  last_active_at DATETIME(3) NULL,
  INDEX learners_created_idx (created_at),
  INDEX learners_active_idx (last_active_at),
  CONSTRAINT learners_status_check CHECK (status IN ('active', 'suspended'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS learner_sessions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  learner_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX learner_sessions_expiry_idx (expires_at),
  CONSTRAINT learner_sessions_learner_fk FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS learner_activity (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  learner_id CHAR(36) NOT NULL,
  client_id VARCHAR(64) NOT NULL,
  type VARCHAR(10) NOT NULL,
  exam VARCHAR(120) NOT NULL,
  topic VARCHAR(80) NULL,
  correct TINYINT(1) NULL,
  hits INT NULL,
  total INT NULL,
  answered INT NULL,
  topic_breakdown JSON NOT NULL,
  recorded_at DATETIME(3) NOT NULL,
  received_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY learner_activity_client_uq (learner_id, client_id),
  INDEX learner_activity_learner_idx (learner_id, recorded_at),
  INDEX learner_activity_recorded_idx (recorded_at),
  INDEX learner_activity_exam_idx (exam),
  CONSTRAINT learner_activity_type_check CHECK (type IN ('practice', 'mock')),
  CONSTRAINT learner_activity_learner_fk FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS certificates (
  id VARCHAR(24) NOT NULL PRIMARY KEY,
  learner_id CHAR(36) NOT NULL,
  name_on_certificate VARCHAR(60) NOT NULL,
  practice_count INT NOT NULL,
  practice_accuracy INT NOT NULL,
  mock_count INT NOT NULL,
  issued_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  revoked_at DATETIME(3) NULL,
  INDEX certificates_learner_idx (learner_id, issued_at),
  INDEX certificates_issued_idx (issued_at),
  CONSTRAINT certificates_learner_fk FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per sign-up, sign-in, sign-out or failed sign-in, for the admin Submissions view.
CREATE TABLE IF NOT EXISTS learner_logins (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  learner_id CHAR(36) NULL,
  email VARCHAR(254) NOT NULL,
  event VARCHAR(16) NOT NULL,
  success TINYINT(1) NOT NULL,
  failure_reason VARCHAR(32) NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX learner_logins_created_idx (created_at),
  INDEX learner_logins_email_idx (email, created_at),
  INDEX learner_logins_learner_idx (learner_id, created_at),
  CONSTRAINT learner_logins_event_check CHECK (event IN ('register', 'login', 'logout', 'failed')),
  CONSTRAINT learner_logins_learner_fk FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email VARCHAR(254) NOT NULL PRIMARY KEY,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
