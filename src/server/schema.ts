import { index, int, longtext, mysqlTable, text, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

export const adminUsers = mysqlTable(
  "admin_users",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 128 }).notNull(),
    passwordSalt: varchar("password_salt", { length: 64 }).notNull(),
    role: varchar("role", { length: 32 }).notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
    updatedAt: varchar("updated_at", { length: 40 }).notNull(),
    lastLoginAt: varchar("last_login_at", { length: 40 }),
  },
  (table) => [uniqueIndex("admin_users_email_idx").on(table.email)],
);

export const adminSessions = mysqlTable(
  "admin_sessions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    adminUserId: varchar("admin_user_id", { length: 36 })
      .notNull()
      .references(() => adminUsers.id),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: varchar("expires_at", { length: 40 }).notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
  },
  (table) => [
    uniqueIndex("admin_sessions_token_hash_idx").on(table.tokenHash),
    index("admin_sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const adminLoginAttempts = mysqlTable(
  "admin_login_attempts",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    ip: varchar("ip", { length: 64 }).notNull(),
    succeeded: int("succeeded").notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
  },
  (table) => [
    index("admin_login_attempts_email_created_idx").on(table.email, table.createdAt),
    index("admin_login_attempts_ip_created_idx").on(table.ip, table.createdAt),
  ],
);

export const adminPasswordResets = mysqlTable(
  "admin_password_resets",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    adminUserId: varchar("admin_user_id", { length: 36 })
      .notNull()
      .references(() => adminUsers.id),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: varchar("expires_at", { length: 40 }).notNull(),
    usedAt: varchar("used_at", { length: 40 }),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
  },
  (table) => [uniqueIndex("admin_password_resets_token_hash_idx").on(table.tokenHash)],
);

export const adminActivityLog = mysqlTable(
  "admin_activity_log",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    actorId: varchar("actor_id", { length: 36 }),
    actorEmail: varchar("actor_email", { length: 255 }),
    action: varchar("action", { length: 64 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: varchar("entity_id", { length: 36 }),
    detail: text("detail"),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
  },
  (table) => [
    index("admin_activity_log_created_at_idx").on(table.createdAt),
    index("admin_activity_log_actor_id_idx").on(table.actorId),
  ],
);

export const qbModules = mysqlTable(
  "qb_modules",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 191 }).notNull(),
    description: text("description").notNull(),
    archived: int("archived").notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
    updatedAt: varchar("updated_at", { length: 40 }).notNull(),
  },
  (table) => [uniqueIndex("qb_modules_name_idx").on(table.name)],
);

export const qbQuestions = mysqlTable(
  "qb_questions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    moduleId: varchar("module_id", { length: 36 })
      .notNull()
      .references(() => qbModules.id),
    text: text("text").notNull(),
    explanation: text("explanation").notNull(),
    active: int("active").notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
    updatedAt: varchar("updated_at", { length: 40 }).notNull(),
  },
  (table) => [index("qb_questions_module_id_idx").on(table.moduleId)],
);

export const qbOptions = mysqlTable(
  "qb_options",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    questionId: varchar("question_id", { length: 36 })
      .notNull()
      .references(() => qbQuestions.id),
    text: text("text").notNull(),
    isCorrect: int("is_correct").notNull(),
    sortOrder: int("sort_order").notNull(),
  },
  (table) => [index("qb_options_question_id_idx").on(table.questionId)],
);

export const qbSections = mysqlTable(
  "qb_sections",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 191 }).notNull(),
    displayOrder: int("display_order").notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
    updatedAt: varchar("updated_at", { length: 40 }).notNull(),
  },
  (table) => [uniqueIndex("qb_sections_name_idx").on(table.name)],
);

export const qbTests = mysqlTable(
  "qb_tests",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    sectionId: varchar("section_id", { length: 36 })
      .notNull()
      .references(() => qbSections.id),
    name: varchar("name", { length: 255 }).notNull(),
    durationMinutes: int("duration_minutes").notNull(),
    passPercent: int("pass_percent").notNull(),
    shuffleOptions: int("shuffle_options").notNull(),
    showAnswers: int("show_answers").notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    createdAt: varchar("created_at", { length: 40 }).notNull(),
    updatedAt: varchar("updated_at", { length: 40 }).notNull(),
  },
  (table) => [index("qb_tests_section_id_idx").on(table.sectionId)],
);

export const qbTestModules = mysqlTable(
  "qb_test_modules",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    testId: varchar("test_id", { length: 36 })
      .notNull()
      .references(() => qbTests.id),
    moduleId: varchar("module_id", { length: 36 })
      .notNull()
      .references(() => qbModules.id),
    questionCount: int("question_count").notNull(),
  },
  (table) => [
    uniqueIndex("qb_test_modules_test_module_idx").on(table.testId, table.moduleId),
    index("qb_test_modules_module_id_idx").on(table.moduleId),
  ],
);

export const qbImportJobs = mysqlTable("qb_import_jobs", {
  id: varchar("id", { length: 36 }).primaryKey(),
  moduleId: varchar("module_id", { length: 36 })
    .notNull()
    .references(() => qbModules.id),
  payload: longtext("payload").notNull(),
  createdAt: varchar("created_at", { length: 40 }).notNull(),
});

export const qbAttempts = mysqlTable(
  "qb_attempts",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    testId: varchar("test_id", { length: 36 })
      .notNull()
      .references(() => qbTests.id),
    candidateId: varchar("candidate_id", { length: 64 }).notNull(),
    candidateName: varchar("candidate_name", { length: 255 }).notNull(),
    candidateEmail: varchar("candidate_email", { length: 255 }).notNull(),
    startedAt: varchar("started_at", { length: 40 }).notNull(),
    submittedAt: varchar("submitted_at", { length: 40 }),
    score: int("score"),
    percentage: varchar("percentage", { length: 16 }),
    passed: int("passed"),
    status: varchar("status", { length: 32 }).notNull(),
  },
  (table) => [
    index("qb_attempts_test_id_idx").on(table.testId),
    index("qb_attempts_candidate_id_idx").on(table.candidateId),
  ],
);

export const qbAttemptQuestions = mysqlTable(
  "qb_attempt_questions",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    attemptId: varchar("attempt_id", { length: 36 })
      .notNull()
      .references(() => qbAttempts.id),
    questionId: varchar("question_id", { length: 36 }).notNull(),
    prompt: text("prompt").notNull(),
    explanation: text("explanation").notNull(),
    sortOrder: int("sort_order").notNull(),
  },
  (table) => [index("qb_attempt_questions_attempt_id_idx").on(table.attemptId)],
);

export const qbAttemptOptions = mysqlTable(
  "qb_attempt_options",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    attemptQuestionId: varchar("attempt_question_id", { length: 36 })
      .notNull()
      .references(() => qbAttemptQuestions.id),
    optionId: varchar("option_id", { length: 36 }).notNull(),
    text: text("text").notNull(),
    isCorrect: int("is_correct").notNull(),
    sortOrder: int("sort_order").notNull(),
  },
  (table) => [index("qb_attempt_options_question_id_idx").on(table.attemptQuestionId)],
);

export const qbAttemptAnswers = mysqlTable(
  "qb_attempt_answers",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    attemptId: varchar("attempt_id", { length: 36 })
      .notNull()
      .references(() => qbAttempts.id),
    attemptQuestionId: varchar("attempt_question_id", { length: 36 })
      .notNull()
      .references(() => qbAttemptQuestions.id),
    selectedOptionId: varchar("selected_option_id", { length: 36 }),
    isCorrect: int("is_correct"),
  },
  (table) => [
    uniqueIndex("qb_attempt_answers_attempt_question_idx").on(table.attemptId, table.attemptQuestionId),
  ],
);
