-- Import once into an empty, dedicated project database. Times use UTC ISO 8601.
CREATE TABLE mayfair_visitors (
 id CHAR(36) PRIMARY KEY, token_hash CHAR(64) UNIQUE NOT NULL,
 name VARCHAR(100) NOT NULL, phone VARCHAR(16) NOT NULL,
 sales_opt_in TINYINT NOT NULL DEFAULT 0,
 callback_requested TINYINT NOT NULL DEFAULT 0, consent_version VARCHAR(100) NOT NULL,
 created_at CHAR(24) NOT NULL, context JSON NOT NULL,
 INDEX (phone), INDEX (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mayfair_activity (
 id CHAR(36) PRIMARY KEY, visitor_id CHAR(36) NOT NULL, session_id CHAR(36) NOT NULL,
 floor SMALLINT, unit INT, page VARCHAR(32) NOT NULL,
 browser VARCHAR(80) NOT NULL, browser_version VARCHAR(255) NOT NULL,
 operating_system VARCHAR(64) NOT NULL, device_type VARCHAR(32) NOT NULL,
 screen_width SMALLINT UNSIGNED NOT NULL, screen_height SMALLINT UNSIGNED NOT NULL,
 language VARCHAR(60) NOT NULL, timezone VARCHAR(100) NOT NULL,
 city VARCHAR(100) NOT NULL, region VARCHAR(100) NOT NULL, country VARCHAR(100) NOT NULL,
 started_at CHAR(24) NOT NULL, last_seen_at CHAR(24) NOT NULL,
 click_count INT UNSIGNED NOT NULL DEFAULT 0, active_seconds INT UNSIGNED NOT NULL DEFAULT 0,
 INDEX (visitor_id,started_at), INDEX (started_at), INDEX (session_id),
 FOREIGN KEY (visitor_id) REFERENCES mayfair_visitors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mayfair_favourites (
 visitor_id CHAR(36) NOT NULL, unit INT NOT NULL, created_at CHAR(24) NOT NULL,
 PRIMARY KEY (visitor_id,unit),
 FOREIGN KEY (visitor_id) REFERENCES mayfair_visitors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mayfair_visits (
 id CHAR(36) PRIMARY KEY, visitor_id CHAR(36) NOT NULL,
 created_at CHAR(24) NOT NULL, context JSON NOT NULL,
 FOREIGN KEY (visitor_id) REFERENCES mayfair_visitors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mayfair_unit_clicks (
 id CHAR(36) PRIMARY KEY, visitor_id CHAR(36) NOT NULL,
 unit INT NOT NULL, floor SMALLINT NOT NULL, occurred_at CHAR(24) NOT NULL,
 FOREIGN KEY (visitor_id) REFERENCES mayfair_visitors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mayfair_favourite_events (
 id CHAR(36) PRIMARY KEY, visitor_id CHAR(36) NOT NULL,
 unit INT NOT NULL, floor SMALLINT NOT NULL, occurred_at CHAR(24) NOT NULL, action VARCHAR(32) NOT NULL,
 FOREIGN KEY (visitor_id) REFERENCES mayfair_visitors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE mayfair_settings (
 id INT PRIMARY KEY, dimension_mode TINYINT NOT NULL CHECK (dimension_mode IN (1,2,3))
) ENGINE=InnoDB;
CREATE TABLE mayfair_admin_limits (
 rate_key VARCHAR(100) PRIMARY KEY, bucket INT NOT NULL, attempts INT UNSIGNED NOT NULL, INDEX (bucket)
) ENGINE=InnoDB;
CREATE TABLE mayfair_admin_sessions (
 token_hash CHAR(64) PRIMARY KEY, password_version CHAR(64) NOT NULL, expires_at CHAR(24) NOT NULL, INDEX (expires_at)
) ENGINE=InnoDB;
CREATE TABLE crm_agents (
 login VARCHAR(48) PRIMARY KEY, password_hash VARCHAR(220) NOT NULL, created_at CHAR(24) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE crm_sessions (
 token_hash CHAR(64) PRIMARY KEY, login VARCHAR(48) NOT NULL,
 expires_at CHAR(24) NOT NULL, INDEX (expires_at),
 FOREIGN KEY (login) REFERENCES crm_agents(login) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE SQL SECURITY INVOKER VIEW mayfair_visitor_summary AS
 SELECT v.id,v.name,v.phone,v.created_at,v.callback_requested,
 (SELECT COALESCE(SUM(a.click_count),0) FROM mayfair_activity a WHERE a.visitor_id=v.id) AS total_clicks,
 (SELECT COALESCE(SUM(a.active_seconds),0) FROM mayfair_activity a WHERE a.visitor_id=v.id) AS total_active_seconds,
 (SELECT COUNT(*) FROM mayfair_activity a WHERE a.visitor_id=v.id) AS page_views,
 (SELECT COUNT(*) FROM mayfair_favourites f WHERE f.visitor_id=v.id) AS favourite_count
 FROM mayfair_visitors v;
