import {
  bigint,
  boolean,
  datetime,
  index,
  int,
  longtext,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

// Drizzle view of `platform-schema-sql.ts`. Foreign keys live in the SQL file only.

const id = (name = "id") => varchar(name, { length: 36 });
const moment = (name: string) => datetime(name, { mode: "date", fsp: 3 });

export const users = mysqlTable(
  "users",
  {
    id: id().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: varchar("image", { length: 512 }),
    blockedAt: moment("blocked_at"),
    blockedReason: varchar("blocked_reason", { length: 500 }),
    deletionRequestedAt: moment("deletion_requested_at"),
    deletedAt: moment("deleted_at"),
    createdAt: moment("created_at").notNull(),
    updatedAt: moment("updated_at").notNull(),
  },
  (table) => [uniqueIndex("users_email_idx").on(table.email)],
);

export const userSessions = mysqlTable(
  "user_sessions",
  {
    id: id().primaryKey(),
    userId: id("user_id").notNull(),
    token: varchar("token", { length: 255 }).notNull(),
    expiresAt: moment("expires_at").notNull(),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    createdAt: moment("created_at").notNull(),
    updatedAt: moment("updated_at").notNull(),
  },
  (table) => [uniqueIndex("user_sessions_token_idx").on(table.token), index("user_sessions_user_id_idx").on(table.userId)],
);

export const userAccounts = mysqlTable(
  "user_accounts",
  {
    id: id().primaryKey(),
    userId: id("user_id").notNull(),
    accountId: varchar("account_id", { length: 255 }).notNull(),
    providerId: varchar("provider_id", { length: 64 }).notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: moment("access_token_expires_at"),
    refreshTokenExpiresAt: moment("refresh_token_expires_at"),
    scope: text("scope"),
    password: varchar("password", { length: 255 }),
    createdAt: moment("created_at").notNull(),
    updatedAt: moment("updated_at").notNull(),
  },
  (table) => [index("user_accounts_user_id_idx").on(table.userId)],
);

export const userVerifications = mysqlTable(
  "user_verifications",
  {
    id: id().primaryKey(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: moment("expires_at").notNull(),
    createdAt: moment("created_at").notNull(),
    updatedAt: moment("updated_at").notNull(),
  },
  (table) => [index("user_verifications_identifier_idx").on(table.identifier)],
);

export const authRateLimits = mysqlTable(
  "auth_rate_limits",
  {
    id: id().primaryKey(),
    key: varchar("key", { length: 255 }).notNull(),
    count: int("count").notNull(),
    lastRequest: bigint("last_request", { mode: "number" }).notNull(),
  },
  (table) => [uniqueIndex("auth_rate_limits_key_idx").on(table.key)],
);

export const userProfiles = mysqlTable("user_profiles", {
  userId: id("user_id").primaryKey(),
  occupation: varchar("occupation", { length: 32 }),
  institution: varchar("institution", { length: 255 }),
  course: varchar("course", { length: 255 }),
  graduationYear: int("graduation_year"),
  dateOfBirth: varchar("date_of_birth", { length: 10 }),
  updatedAt: moment("updated_at").notNull(),
});

export const actionLimits = mysqlTable("action_limits", {
  bucket: varchar("bucket", { length: 191 }).primaryKey(),
  hits: int("hits").notNull(),
  windowEndsAt: moment("window_ends_at").notNull(),
});

export const organisations = mysqlTable("organisations", {
  id: id().primaryKey(),
  ownerUserId: id("owner_user_id").notNull(),
  name: varchar("name", { length: 191 }).notNull(),
  type: varchar("type", { length: 32 }).notNull(),
  website: varchar("website", { length: 512 }),
  description: text("description").notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  statusReason: varchar("status_reason", { length: 1000 }),
  reviewedAt: moment("reviewed_at"),
  createdAt: moment("created_at").notNull(),
  updatedAt: moment("updated_at").notNull(),
});

export const storedFiles = mysqlTable("stored_files", {
  id: id().primaryKey(),
  ownerUserId: id("owner_user_id").notNull(),
  purpose: varchar("purpose", { length: 32 }).notNull(),
  storageKey: varchar("storage_key", { length: 255 }).notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  contentType: varchar("content_type", { length: 127 }).notNull(),
  sizeBytes: int("size_bytes").notNull(),
  createdAt: moment("created_at").notNull(),
});

export const competitions = mysqlTable("competitions", {
  id: id().primaryKey(),
  organisationId: id("organisation_id").notNull(),
  slug: varchar("slug", { length: 191 }).notNull(),
  title: varchar("title", { length: 191 }).notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  summary: varchar("summary", { length: 300 }).notNull(),
  description: text("description").notNull(),
  rules: text("rules").notNull(),
  mode: varchar("mode", { length: 16 }).notNull(),
  venue: varchar("venue", { length: 255 }).notNull(),
  bannerFileId: id("banner_file_id"),
  registrationOpensAt: moment("registration_opens_at"),
  registrationClosesAt: moment("registration_closes_at"),
  startsAt: moment("starts_at"),
  endsAt: moment("ends_at"),
  eligibleOccupation: varchar("eligible_occupation", { length: 32 }).notNull(),
  minGraduationYear: int("min_graduation_year"),
  maxGraduationYear: int("max_graduation_year"),
  eligibilityNote: varchar("eligibility_note", { length: 1000 }).notNull(),
  minTeamSize: int("min_team_size").notNull(),
  maxTeamSize: int("max_team_size").notNull(),
  prizes: text("prizes").notNull(),
  contactName: varchar("contact_name", { length: 191 }).notNull(),
  contactEmail: varchar("contact_email", { length: 255 }).notNull(),
  contactPhone: varchar("contact_phone", { length: 32 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  statusReason: varchar("status_reason", { length: 1000 }),
  submittedAt: moment("submitted_at"),
  publishedAt: moment("published_at"),
  createdAt: moment("created_at").notNull(),
  updatedAt: moment("updated_at").notNull(),
});

export const competitionRounds = mysqlTable("competition_rounds", {
  id: id().primaryKey(),
  competitionId: id("competition_id").notNull(),
  position: int("position").notNull(),
  title: varchar("title", { length: 191 }).notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  instructions: text("instructions").notNull(),
  externalUrl: varchar("external_url", { length: 512 }).notNull(),
  startsAt: moment("starts_at"),
  endsAt: moment("ends_at"),
  createdAt: moment("created_at").notNull(),
  updatedAt: moment("updated_at").notNull(),
});

export const entries = mysqlTable("entries", {
  id: id().primaryKey(),
  competitionId: id("competition_id").notNull(),
  teamName: varchar("team_name", { length: 100 }),
  status: varchar("status", { length: 32 }).notNull(),
  createdAt: moment("created_at").notNull(),
  updatedAt: moment("updated_at").notNull(),
});

export const entryMembers = mysqlTable("entry_members", {
  id: id().primaryKey(),
  entryId: id("entry_id").notNull(),
  competitionId: id("competition_id").notNull(),
  userId: id("user_id").notNull(),
  role: varchar("role", { length: 16 }).notNull(),
  sharedName: varchar("shared_name", { length: 255 }).notNull(),
  sharedEmail: varchar("shared_email", { length: 255 }).notNull(),
  sharedOccupation: varchar("shared_occupation", { length: 32 }).notNull(),
  sharedInstitution: varchar("shared_institution", { length: 255 }).notNull(),
  sharedCourse: varchar("shared_course", { length: 255 }),
  sharedGraduationYear: int("shared_graduation_year"),
  consentedAt: moment("consented_at").notNull(),
  joinedAt: moment("joined_at").notNull(),
});

export const teamInvites = mysqlTable("team_invites", {
  id: id().primaryKey(),
  entryId: id("entry_id").notNull(),
  token: varchar("token", { length: 64 }).notNull(),
  email: varchar("email", { length: 255 }),
  status: varchar("status", { length: 16 }).notNull(),
  createdByUserId: id("created_by_user_id").notNull(),
  createdAt: moment("created_at").notNull(),
  respondedAt: moment("responded_at"),
});

export const submissions = mysqlTable("submissions", {
  id: id().primaryKey(),
  roundId: id("round_id").notNull(),
  entryId: id("entry_id").notNull(),
  body: text("body").notNull(),
  links: text("links").notNull(),
  fileId: id("file_id"),
  submittedByUserId: id("submitted_by_user_id").notNull(),
  version: int("version").notNull(),
  receivedAt: moment("received_at").notNull(),
});

export const roundOutcomes = mysqlTable("round_outcomes", {
  id: id().primaryKey(),
  roundId: id("round_id").notNull(),
  entryId: id("entry_id").notNull(),
  outcome: varchar("outcome", { length: 32 }).notNull(),
  updatedAt: moment("updated_at").notNull(),
});

export const resultVersions = mysqlTable("result_versions", {
  id: id().primaryKey(),
  roundId: id("round_id").notNull(),
  version: int("version").notNull(),
  outcomes: longtext("outcomes").notNull(),
  correctionReason: varchar("correction_reason", { length: 1000 }),
  publishedByUserId: id("published_by_user_id").notNull(),
  publishedAt: moment("published_at").notNull(),
});

export const competitionLog = mysqlTable("competition_log", {
  id: id().primaryKey(),
  competitionId: id("competition_id").notNull(),
  actorType: varchar("actor_type", { length: 16 }).notNull(),
  actorId: id("actor_id").notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  detail: text("detail").notNull(),
  createdAt: moment("created_at").notNull(),
});

export const emailMessages = mysqlTable("email_messages", {
  id: id().primaryKey(),
  recipient: varchar("recipient", { length: 255 }).notNull(),
  template: varchar("template", { length: 64 }).notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  html: text("html").notNull(),
  status: varchar("status", { length: 16 }).notNull(),
  attempts: int("attempts").notNull(),
  lastError: varchar("last_error", { length: 500 }),
  sendAfter: moment("send_after").notNull(),
  createdAt: moment("created_at").notNull(),
  sentAt: moment("sent_at"),
});

export const contactMessages = mysqlTable("contact_messages", {
  id: id().primaryKey(),
  name: varchar("name", { length: 191 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  topic: varchar("topic", { length: 191 }).notNull(),
  message: text("message").notNull(),
  handledAt: moment("handled_at"),
  createdAt: moment("created_at").notNull(),
});
