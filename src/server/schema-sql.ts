import { QB_SCHEMA_STATEMENTS } from "@/server/qb-schema-sql";

export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS admin_users (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    email VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(128) NOT NULL,
    password_salt VARCHAR(64) NOT NULL,
    role VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    last_login_at VARCHAR(40),
    UNIQUE KEY admin_users_email_idx (email)
  )`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    admin_user_id VARCHAR(36) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at VARCHAR(40) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    ip VARCHAR(64),
    user_agent VARCHAR(512),
    UNIQUE KEY admin_sessions_token_hash_idx (token_hash),
    KEY admin_sessions_expires_at_idx (expires_at),
    CONSTRAINT admin_sessions_admin_user_id_fk FOREIGN KEY (admin_user_id) REFERENCES admin_users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS admin_login_attempts (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    email VARCHAR(255) NOT NULL,
    ip VARCHAR(64) NOT NULL,
    succeeded INT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    KEY admin_login_attempts_email_created_idx (email, created_at),
    KEY admin_login_attempts_ip_created_idx (ip, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS admin_password_resets (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    admin_user_id VARCHAR(36) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at VARCHAR(40) NOT NULL,
    used_at VARCHAR(40),
    created_at VARCHAR(40) NOT NULL,
    UNIQUE KEY admin_password_resets_token_hash_idx (token_hash),
    CONSTRAINT admin_password_resets_admin_user_id_fk FOREIGN KEY (admin_user_id) REFERENCES admin_users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS admin_activity_log (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    actor_id VARCHAR(36),
    actor_email VARCHAR(255),
    action VARCHAR(64) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id VARCHAR(36),
    detail TEXT,
    created_at VARCHAR(40) NOT NULL,
    KEY admin_activity_log_created_at_idx (created_at),
    KEY admin_activity_log_actor_id_idx (actor_id)
  )`,
  ...QB_SCHEMA_STATEMENTS,
];
