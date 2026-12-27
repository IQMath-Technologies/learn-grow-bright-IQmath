import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import mysql from "mysql2/promise";

function readEnvFile() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const index = trimmed.indexOf("=");
      if (index <= 0) continue;
      const key = trimmed.slice(0, index);
      const value = trimmed.slice(index + 1);
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // Local .env is optional when the process already has the keys.
  }
}

function readLocalMysql() {
  try {
    return JSON.parse(readFileSync(resolve(process.cwd(), ".local/mysql.json"), "utf8"));
  } catch {
    return null;
  }
}

function databaseConfig() {
  const host = process.env.TIDB_HOST?.trim();
  const user = process.env.TIDB_USER?.trim();
  const database = process.env.TIDB_DATABASE?.trim();
  if (host && user && database) {
    const sslFlag = process.env.TIDB_ENABLE_SSL?.trim();
    return {
      host,
      port: Number(process.env.TIDB_PORT || 4000),
      user,
      password: process.env.TIDB_PASSWORD ?? "",
      database,
      ssl: sslFlag ? sslFlag === "true" : host.includes("tidbcloud.com"),
    };
  }
  const local = readLocalMysql();
  if (local) return { ...local, ssl: false };
  throw new Error("Set TiDB keys in .env, or start the local MySQL fallback with npm run db:local.");
}

const SCHEMA_STATEMENTS = [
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
  `CREATE TABLE IF NOT EXISTS qb_modules (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    name VARCHAR(191) NOT NULL,
    description TEXT NOT NULL,
    archived INT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    UNIQUE KEY qb_modules_name_idx (name)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_questions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    module_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    explanation TEXT NOT NULL,
    active INT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    KEY qb_questions_module_id_idx (module_id),
    CONSTRAINT qb_questions_module_id_fk FOREIGN KEY (module_id) REFERENCES qb_modules(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_options (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    question_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    is_correct INT NOT NULL,
    sort_order INT NOT NULL,
    KEY qb_options_question_id_idx (question_id),
    CONSTRAINT qb_options_question_id_fk FOREIGN KEY (question_id) REFERENCES qb_questions(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_sections (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    name VARCHAR(191) NOT NULL,
    display_order INT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    UNIQUE KEY qb_sections_name_idx (name)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_tests (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    section_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    duration_minutes INT NOT NULL,
    pass_percent INT NOT NULL,
    shuffle_options INT NOT NULL,
    show_answers INT NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    updated_at VARCHAR(40) NOT NULL,
    KEY qb_tests_section_id_idx (section_id),
    CONSTRAINT qb_tests_section_id_fk FOREIGN KEY (section_id) REFERENCES qb_sections(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_test_modules (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    test_id VARCHAR(36) NOT NULL,
    module_id VARCHAR(36) NOT NULL,
    question_count INT NOT NULL,
    UNIQUE KEY qb_test_modules_test_module_idx (test_id, module_id),
    KEY qb_test_modules_module_id_idx (module_id),
    CONSTRAINT qb_test_modules_test_id_fk FOREIGN KEY (test_id) REFERENCES qb_tests(id),
    CONSTRAINT qb_test_modules_module_id_fk FOREIGN KEY (module_id) REFERENCES qb_modules(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_import_jobs (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    module_id VARCHAR(36) NOT NULL,
    payload LONGTEXT NOT NULL,
    created_at VARCHAR(40) NOT NULL,
    CONSTRAINT qb_import_jobs_module_id_fk FOREIGN KEY (module_id) REFERENCES qb_modules(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_attempts (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    test_id VARCHAR(36) NOT NULL,
    candidate_id VARCHAR(64) NOT NULL,
    candidate_name VARCHAR(255) NOT NULL,
    candidate_email VARCHAR(255) NOT NULL,
    started_at VARCHAR(40) NOT NULL,
    submitted_at VARCHAR(40),
    score INT,
    percentage VARCHAR(16),
    passed INT,
    status VARCHAR(32) NOT NULL,
    KEY qb_attempts_test_id_idx (test_id),
    KEY qb_attempts_candidate_id_idx (candidate_id),
    CONSTRAINT qb_attempts_test_id_fk FOREIGN KEY (test_id) REFERENCES qb_tests(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_attempt_questions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    attempt_id VARCHAR(36) NOT NULL,
    question_id VARCHAR(36) NOT NULL,
    prompt TEXT NOT NULL,
    explanation TEXT NOT NULL,
    sort_order INT NOT NULL,
    KEY qb_attempt_questions_attempt_id_idx (attempt_id),
    CONSTRAINT qb_attempt_questions_attempt_id_fk FOREIGN KEY (attempt_id) REFERENCES qb_attempts(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_attempt_options (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    attempt_question_id VARCHAR(36) NOT NULL,
    option_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    is_correct INT NOT NULL,
    sort_order INT NOT NULL,
    KEY qb_attempt_options_question_id_idx (attempt_question_id),
    CONSTRAINT qb_attempt_options_question_id_fk FOREIGN KEY (attempt_question_id) REFERENCES qb_attempt_questions(id)
  )`,
  `CREATE TABLE IF NOT EXISTS qb_attempt_answers (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    attempt_id VARCHAR(36) NOT NULL,
    attempt_question_id VARCHAR(36) NOT NULL,
    selected_option_id VARCHAR(36),
    is_correct INT,
    UNIQUE KEY qb_attempt_answers_attempt_question_idx (attempt_id, attempt_question_id),
    CONSTRAINT qb_attempt_answers_attempt_id_fk FOREIGN KEY (attempt_id) REFERENCES qb_attempts(id),
    CONSTRAINT qb_attempt_answers_question_id_fk FOREIGN KEY (attempt_question_id) REFERENCES qb_attempt_questions(id)
  )`,
];

readEnvFile();
const config = databaseConfig();
const connection = await mysql.createConnection({
  host: config.host,
  port: config.port,
  user: config.user,
  password: config.password,
  database: config.database,
  ssl: config.ssl ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  multipleStatements: false,
});

for (const statement of SCHEMA_STATEMENTS) {
  await connection.query(statement);
}
await connection.end();
console.log(`Applied IQmath schema on ${config.host}:${config.port}/${config.database}`);
