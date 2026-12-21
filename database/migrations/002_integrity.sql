CREATE UNIQUE INDEX jobs_id_school ON job_posts(id,school_id);
CREATE UNIQUE INDEX one_live_interview ON interviews(application_id) WHERE status IN ('SCHEDULED','ACCEPTED','RESCHEDULE_REQUESTED');
CREATE INDEX application_history_order ON application_history(application_id,created_at);
CREATE INDEX candidate_notes_application ON candidate_notes(application_id,created_at);
CREATE INDEX verifications_school ON school_verifications(school_id,decision);
CREATE INDEX teacher_discovery ON teacher_profiles(discoverable,open_to_work,subject_id,province);
