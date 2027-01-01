export const COURSE_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS courses (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    slug VARCHAR(191) NOT NULL,
    title VARCHAR(191) NOT NULL,
    summary VARCHAR(300) NOT NULL,
    description TEXT NOT NULL,
    topic VARCHAR(191) NOT NULL,
    level VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY courses_slug_idx (slug),
    KEY courses_status_idx (status)
  )`,

  `CREATE TABLE IF NOT EXISTS course_modules (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    title VARCHAR(191) NOT NULL,
    position INT NOT NULL,
    UNIQUE KEY course_modules_position_idx (course_id, position),
    CONSTRAINT course_modules_course_fk
      FOREIGN KEY (course_id) REFERENCES courses(id)
      ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS course_lessons (
    id VARCHAR(36) PRIMARY KEY NOT NULL,
    module_id VARCHAR(36) NOT NULL,
    title VARCHAR(191) NOT NULL,
    content TEXT NOT NULL,
    position INT NOT NULL,
    video_service VARCHAR(32),
    video_id VARCHAR(191),
    UNIQUE KEY course_lessons_position_idx (module_id, position),
    CONSTRAINT course_lessons_module_fk
      FOREIGN KEY (module_id) REFERENCES course_modules(id)
      ON DELETE CASCADE
  )`,
];
