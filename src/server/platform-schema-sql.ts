/**
 * Tables for accounts, organisations, competitions and entries.
 *
 * Keep in step with `platform-schema.ts`; `platform-schema.test.ts` fails when the two disagree.
 * Never edit a migration that has reached a shared database: add a new one in `migrations.ts`.
 */
export const PLATFORM_SCHEMA_STATEMENTS = [
  // Accounts. Better Auth owns these five tables.
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    image VARCHAR(512),
    blocked_at DATETIME(3),
    blocked_reason VARCHAR(500),
    deletion_requested_at DATETIME(3),
    deleted_at DATETIME(3),
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY users_email_idx (email)
  )`,
  `CREATE TABLE IF NOT EXISTS user_sessions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    token VARCHAR(255) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    ip_address VARCHAR(64),
    user_agent VARCHAR(512),
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY user_sessions_token_idx (token),
    KEY user_sessions_user_id_idx (user_id),
    CONSTRAINT user_sessions_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS user_accounts (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    account_id VARCHAR(255) NOT NULL,
    provider_id VARCHAR(64) NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    id_token TEXT,
    access_token_expires_at DATETIME(3),
    refresh_token_expires_at DATETIME(3),
    scope TEXT,
    password VARCHAR(255),
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY user_accounts_user_id_idx (user_id),
    CONSTRAINT user_accounts_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS user_verifications (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    identifier VARCHAR(255) NOT NULL,
    value TEXT NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY user_verifications_identifier_idx (identifier)
  )`,
  `CREATE TABLE IF NOT EXISTS auth_rate_limits (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    \`key\` VARCHAR(255) NOT NULL,
    \`count\` INT NOT NULL,
    last_request BIGINT NOT NULL,
    UNIQUE KEY auth_rate_limits_key_idx (\`key\`)
  )`,
  `CREATE TABLE IF NOT EXISTS user_profiles (
    user_id VARCHAR(36) PRIMARY KEY NOT NULL,
    occupation VARCHAR(32),
    institution VARCHAR(255),
    course VARCHAR(255),
    graduation_year INT,
    date_of_birth VARCHAR(10),
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT user_profiles_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  // Limits for actions outside Better Auth, such as registering or sending invitations.
  `CREATE TABLE IF NOT EXISTS action_limits (
    bucket VARCHAR(191) PRIMARY KEY NOT NULL,
    hits INT NOT NULL,
    window_ends_at DATETIME(3) NOT NULL
  )`,

  // Organisations and competitions.
  `CREATE TABLE IF NOT EXISTS organisations (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    owner_user_id VARCHAR(36) NOT NULL,
    name VARCHAR(191) NOT NULL,
    type VARCHAR(32) NOT NULL,
    website VARCHAR(512),
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL,
    status_reason VARCHAR(1000),
    reviewed_at DATETIME(3),
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY organisations_owner_idx (owner_user_id),
    KEY organisations_status_idx (status),
    CONSTRAINT organisations_owner_fk FOREIGN KEY (owner_user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS stored_files (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    owner_user_id VARCHAR(36) NOT NULL,
    purpose VARCHAR(32) NOT NULL,
    storage_key VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(127) NOT NULL,
    size_bytes INT NOT NULL,
    created_at DATETIME(3) NOT NULL,
    KEY stored_files_owner_idx (owner_user_id),
    CONSTRAINT stored_files_owner_fk FOREIGN KEY (owner_user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS competitions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    organisation_id VARCHAR(36) NOT NULL,
    slug VARCHAR(191) NOT NULL,
    title VARCHAR(191) NOT NULL,
    kind VARCHAR(32) NOT NULL,
    summary VARCHAR(300) NOT NULL,
    description TEXT NOT NULL,
    rules TEXT NOT NULL,
    mode VARCHAR(16) NOT NULL,
    venue VARCHAR(255) NOT NULL,
    banner_file_id VARCHAR(36),
    registration_opens_at DATETIME(3),
    registration_closes_at DATETIME(3),
    starts_at DATETIME(3),
    ends_at DATETIME(3),
    eligible_occupation VARCHAR(32) NOT NULL,
    min_graduation_year INT,
    max_graduation_year INT,
    eligibility_note VARCHAR(1000) NOT NULL,
    min_team_size INT NOT NULL,
    max_team_size INT NOT NULL,
    prizes TEXT NOT NULL,
    contact_name VARCHAR(191) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    status_reason VARCHAR(1000),
    submitted_at DATETIME(3),
    published_at DATETIME(3),
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY competitions_slug_idx (slug),
    KEY competitions_organisation_idx (organisation_id),
    KEY competitions_status_idx (status, registration_closes_at),
    CONSTRAINT competitions_organisation_fk FOREIGN KEY (organisation_id) REFERENCES organisations(id),
    CONSTRAINT competitions_banner_fk FOREIGN KEY (banner_file_id) REFERENCES stored_files(id)
  )`,
  `CREATE TABLE IF NOT EXISTS competition_rounds (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    competition_id VARCHAR(36) NOT NULL,
    position INT NOT NULL,
    title VARCHAR(191) NOT NULL,
    kind VARCHAR(32) NOT NULL,
    instructions TEXT NOT NULL,
    external_url VARCHAR(512) NOT NULL,
    starts_at DATETIME(3),
    ends_at DATETIME(3),
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY competition_rounds_competition_idx (competition_id, position),
    CONSTRAINT competition_rounds_competition_fk FOREIGN KEY (competition_id) REFERENCES competitions(id)
  )`,

  // One entry is one team, or one person entering alone.
  `CREATE TABLE IF NOT EXISTS entries (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    competition_id VARCHAR(36) NOT NULL,
    team_name VARCHAR(100),
    status VARCHAR(32) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY entries_competition_idx (competition_id, status),
    CONSTRAINT entries_competition_fk FOREIGN KEY (competition_id) REFERENCES competitions(id)
  )`,
  // The unique key on (competition_id, user_id) is what guarantees one entry per person, even when
  // two requests arrive together. Leaving a team deletes the row. The copied profile columns are
  // exactly what the person agreed to share with the organiser.
  `CREATE TABLE IF NOT EXISTS entry_members (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    entry_id VARCHAR(36) NOT NULL,
    competition_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    role VARCHAR(16) NOT NULL,
    shared_name VARCHAR(255) NOT NULL,
    shared_email VARCHAR(255) NOT NULL,
    shared_occupation VARCHAR(32) NOT NULL,
    shared_institution VARCHAR(255) NOT NULL,
    shared_course VARCHAR(255),
    shared_graduation_year INT,
    consented_at DATETIME(3) NOT NULL,
    joined_at DATETIME(3) NOT NULL,
    UNIQUE KEY entry_members_one_entry_idx (competition_id, user_id),
    KEY entry_members_entry_idx (entry_id),
    KEY entry_members_user_idx (user_id),
    CONSTRAINT entry_members_entry_fk FOREIGN KEY (entry_id) REFERENCES entries(id),
    CONSTRAINT entry_members_competition_fk FOREIGN KEY (competition_id) REFERENCES competitions(id),
    CONSTRAINT entry_members_user_fk FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  // The token is kept readable because the leader needs to copy the same link again later. It only
  // lets someone ask to join one team before registration closes.
  `CREATE TABLE IF NOT EXISTS team_invites (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    entry_id VARCHAR(36) NOT NULL,
    token VARCHAR(64) NOT NULL,
    email VARCHAR(255),
    status VARCHAR(16) NOT NULL,
    created_by_user_id VARCHAR(36) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    responded_at DATETIME(3),
    UNIQUE KEY team_invites_token_idx (token),
    KEY team_invites_entry_idx (entry_id),
    CONSTRAINT team_invites_entry_fk FOREIGN KEY (entry_id) REFERENCES entries(id),
    CONSTRAINT team_invites_creator_fk FOREIGN KEY (created_by_user_id) REFERENCES users(id)
  )`,

  // Submissions and results.
  `CREATE TABLE IF NOT EXISTS submissions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    round_id VARCHAR(36) NOT NULL,
    entry_id VARCHAR(36) NOT NULL,
    body TEXT NOT NULL,
    links TEXT NOT NULL,
    file_id VARCHAR(36),
    submitted_by_user_id VARCHAR(36) NOT NULL,
    version INT NOT NULL,
    received_at DATETIME(3) NOT NULL,
    UNIQUE KEY submissions_round_entry_idx (round_id, entry_id),
    KEY submissions_entry_idx (entry_id),
    CONSTRAINT submissions_round_fk FOREIGN KEY (round_id) REFERENCES competition_rounds(id),
    CONSTRAINT submissions_entry_fk FOREIGN KEY (entry_id) REFERENCES entries(id),
    CONSTRAINT submissions_file_fk FOREIGN KEY (file_id) REFERENCES stored_files(id),
    CONSTRAINT submissions_user_fk FOREIGN KEY (submitted_by_user_id) REFERENCES users(id)
  )`,
  // Working outcomes the organiser is still editing. Participants never read this table.
  `CREATE TABLE IF NOT EXISTS round_outcomes (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    round_id VARCHAR(36) NOT NULL,
    entry_id VARCHAR(36) NOT NULL,
    outcome VARCHAR(32) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY round_outcomes_round_entry_idx (round_id, entry_id),
    CONSTRAINT round_outcomes_round_fk FOREIGN KEY (round_id) REFERENCES competition_rounds(id),
    CONSTRAINT round_outcomes_entry_fk FOREIGN KEY (entry_id) REFERENCES entries(id)
  )`,
  // Each publish adds a version with a full copy of the outcomes, so corrections keep the old one.
  `CREATE TABLE IF NOT EXISTS result_versions (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    round_id VARCHAR(36) NOT NULL,
    version INT NOT NULL,
    outcomes LONGTEXT NOT NULL,
    correction_reason VARCHAR(1000),
    published_by_user_id VARCHAR(36) NOT NULL,
    published_at DATETIME(3) NOT NULL,
    UNIQUE KEY result_versions_round_version_idx (round_id, version),
    CONSTRAINT result_versions_round_fk FOREIGN KEY (round_id) REFERENCES competition_rounds(id),
    CONSTRAINT result_versions_user_fk FOREIGN KEY (published_by_user_id) REFERENCES users(id)
  )`,

  // Records.
  `CREATE TABLE IF NOT EXISTS competition_log (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    competition_id VARCHAR(36) NOT NULL,
    actor_type VARCHAR(16) NOT NULL,
    actor_id VARCHAR(36) NOT NULL,
    action VARCHAR(64) NOT NULL,
    detail TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL,
    KEY competition_log_competition_idx (competition_id, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS email_messages (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    recipient VARCHAR(255) NOT NULL,
    template VARCHAR(64) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    html TEXT NOT NULL,
    status VARCHAR(16) NOT NULL,
    attempts INT NOT NULL,
    last_error VARCHAR(500),
    send_after DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    sent_at DATETIME(3),
    KEY email_messages_status_idx (status, send_after),
    KEY email_messages_created_idx (created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS contact_messages (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    name VARCHAR(191) NOT NULL,
    email VARCHAR(255) NOT NULL,
    topic VARCHAR(191) NOT NULL,
    message TEXT NOT NULL,
    handled_at DATETIME(3),
    created_at DATETIME(3) NOT NULL,
    KEY contact_messages_created_idx (created_at)
  )`,
];
