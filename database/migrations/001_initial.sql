CREATE TABLE users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('TEACHER','SCHOOL','ADMIN')),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE login_limits (id TEXT PRIMARY KEY, failures INTEGER NOT NULL DEFAULT 0, locked_until TEXT, updated_at TEXT NOT NULL);
CREATE TABLE subjects (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, category TEXT NOT NULL);
CREATE TABLE schools (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, province TEXT NOT NULL, district TEXT NOT NULL DEFAULT '',
 school_type TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', benefits TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '',
 verification TEXT NOT NULL DEFAULT 'DRAFT' CHECK(verification IN ('DRAFT','PENDING','VERIFIED','NEEDS_INFO')),
 verification_note TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 initials TEXT NOT NULL DEFAULT 'TM', color TEXT NOT NULL DEFAULT 'green', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE school_members (school_id TEXT NOT NULL REFERENCES schools(id), user_id TEXT NOT NULL REFERENCES users(id), role TEXT NOT NULL CHECK(role IN ('OWNER','ADMINISTRATOR','RECRUITER')), PRIMARY KEY(school_id,user_id));
CREATE TABLE documents (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id), name TEXT NOT NULL, storage_key TEXT NOT NULL UNIQUE, mime TEXT NOT NULL, size INTEGER NOT NULL CHECK(size > 0 AND size <= 5242880), created_at TEXT NOT NULL);
CREATE TABLE school_verifications (id TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id), submitted_by TEXT NOT NULL REFERENCES users(id), evidence_id TEXT NOT NULL REFERENCES documents(id), note TEXT NOT NULL DEFAULT '', decision TEXT NOT NULL DEFAULT 'PENDING', reviewed_by TEXT REFERENCES users(id), created_at TEXT NOT NULL, reviewed_at TEXT);
CREATE TABLE teacher_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id), phone TEXT NOT NULL DEFAULT '', headline TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '',
 province TEXT NOT NULL DEFAULT '', subject_id TEXT REFERENCES subjects(id), level TEXT NOT NULL DEFAULT '', years INTEGER NOT NULL DEFAULT 0 CHECK(years >= 0 AND years <= 60),
 license TEXT NOT NULL DEFAULT 'NONE', license_expires TEXT, university TEXT NOT NULL DEFAULT '', degree TEXT NOT NULL DEFAULT '', major TEXT NOT NULL DEFAULT '',
 experience TEXT NOT NULL DEFAULT '', skills TEXT NOT NULL DEFAULT '[]', preferred_provinces TEXT NOT NULL DEFAULT '[]', expected_salary INTEGER CHECK(expected_salary >= 0),
 portfolio_url TEXT NOT NULL DEFAULT '', discoverable INTEGER NOT NULL DEFAULT 0 CHECK(discoverable IN (0,1)), open_to_work INTEGER NOT NULL DEFAULT 1 CHECK(open_to_work IN (0,1)),
 resume_id TEXT REFERENCES documents(id), updated_at TEXT NOT NULL
);
CREATE TABLE job_posts (
 id TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id), title TEXT NOT NULL, subject_id TEXT NOT NULL REFERENCES subjects(id), level TEXT NOT NULL,
 description TEXT NOT NULL, requirements TEXT NOT NULL DEFAULT '', min_years INTEGER NOT NULL DEFAULT 0 CHECK(min_years >= 0 AND min_years <= 60), requires_license INTEGER NOT NULL DEFAULT 0 CHECK(requires_license IN (0,1)),
 salary_min INTEGER, salary_max INTEGER, job_type TEXT NOT NULL, vacancies INTEGER NOT NULL DEFAULT 1 CHECK(vacancies > 0), skills TEXT NOT NULL DEFAULT '[]',
 status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PUBLISHED','PAUSED','CLOSED','EXPIRED','ARCHIVED')),
 form_version_id TEXT, published_at TEXT, opens_at TEXT NOT NULL, closes_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 CHECK(salary_min IS NULL OR salary_min >= 0), CHECK(salary_max IS NULL OR salary_max >= salary_min), CHECK(closes_at > opens_at)
);
CREATE INDEX jobs_search ON job_posts(status,subject_id,closes_at);
CREATE INDEX jobs_school ON job_posts(school_id);
CREATE INDEX schools_location ON schools(province,school_type);
CREATE TABLE form_versions (id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES job_posts(id), version INTEGER NOT NULL CHECK(version > 0), fields TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(job_id,version));
CREATE TABLE applications (
 id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES job_posts(id), teacher_id TEXT NOT NULL REFERENCES users(id), school_id TEXT NOT NULL REFERENCES schools(id),
 status TEXT NOT NULL CHECK(status IN ('SUBMITTED','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','INTERVIEW_COMPLETED','OFFERED','HIRED','REJECTED','WITHDRAWN','OFFER_DECLINED')),
 snapshot TEXT NOT NULL, answers TEXT NOT NULL, form_version_id TEXT REFERENCES form_versions(id), created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 UNIQUE(job_id,teacher_id)
);
CREATE INDEX applications_school_status ON applications(school_id,status);
CREATE INDEX applications_teacher ON applications(teacher_id);
CREATE TABLE application_history (id TEXT PRIMARY KEY, application_id TEXT NOT NULL REFERENCES applications(id), actor_id TEXT NOT NULL REFERENCES users(id), status TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE candidate_notes (id TEXT PRIMARY KEY, application_id TEXT NOT NULL REFERENCES applications(id), author_id TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE interviews (
 id TEXT PRIMARY KEY, application_id TEXT NOT NULL REFERENCES applications(id), starts_at TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('ONLINE','ONSITE')), location TEXT NOT NULL,
 details TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK(status IN ('SCHEDULED','ACCEPTED','DECLINED','RESCHEDULE_REQUESTED','COMPLETED','CANCELLED')), created_at TEXT NOT NULL
);
CREATE INDEX interviews_application ON interviews(application_id);
CREATE TABLE saved_jobs (user_id TEXT NOT NULL REFERENCES users(id), job_id TEXT NOT NULL REFERENCES job_posts(id), created_at TEXT NOT NULL, PRIMARY KEY(user_id,job_id));
CREATE TABLE notifications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL, body TEXT NOT NULL, href TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0 CHECK(is_read IN (0,1)), created_at TEXT NOT NULL);
CREATE INDEX notifications_user ON notifications(user_id,is_read,created_at);
CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id), action TEXT NOT NULL, entity_id TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
