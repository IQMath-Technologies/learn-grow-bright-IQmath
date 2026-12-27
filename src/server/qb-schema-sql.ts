export const QB_SCHEMA_STATEMENTS = [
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
