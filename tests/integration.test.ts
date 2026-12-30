import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile, readdir, rm } from 'node:fs/promises';
import { query, transaction, closeDatabase, now, id } from '../src/lib/db.ts';
import { register, login, sessionUser, hashPassword, rateLimit, tokenHash } from '../src/services/auth.ts';
import { saveProfile, saveSchool, saveJob, submitVerification, adminAction, setJobStatus, requireMembership, audit } from '../src/services/organizations.ts';
import { applyToJob, authorizedApplication, setApplicationStatus, addNote, scheduleInterview, respondInterview, discoverCandidates, inviteToApply } from '../src/services/applications.ts';
import { uploadDocument, downloadDocument } from '../src/services/documents.ts';
import type { JobFilters } from '../src/repositories/index.ts';
import { countJobs, openSubjects, getProfile, getJob, getFields, getApplication, listJobs, applicationInterviews, applicationNotes, applicationTimeline, getSchool, getSchoolMembership, getNotifications, invitedTeachers } from '../src/repositories/index.ts';
import { jobFacets } from '../src/services/job-facets.ts';
import { demoPdf } from '../scripts/pdf-fixture.ts';
import type { User } from '../src/lib/types.ts';
import { profile as exampleProfile } from './fixtures.ts';
import { testDatabase } from './test-database.ts';
const database = testDatabase(process.env);
Object.assign(process.env, database);
process.env.PRIVATE_DOCUMENT_DIR = `.data/test-documents-${process.pid}`;
const client = '203.0.113.10';
/** Runs `npm run admin:grant` in a process of its own and types `typed` as its answers. */
const grantAdmin = (args: string[], typed = '', env = process.env) => new Promise<{ code: number; text: string }>(done => execFile(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', 'scripts/grant-admin.ts', ...args], { env }, (error, out, err) => done({ code: Number(error?.code ?? 0), text: out + err })).stdin!.end(typed));
test('the administrator command never shows the password of a database it cannot use', async () => {
    const good = 'postgresql://someone:not-to-be-shown@127.0.0.1:1/live', template = 'postgresql://someone:[YOUR-DATABASE-PASSWORD]@127.0.0.1:1/live';
    const attempts: [typed: string, says: RegExp][] = [
        [`${good}\n`, /127\.0\.0\.1:1\/live[^]*เชื่อมต่อฐานข้อมูลไม่ได้/],
        // Supabase hands out the address with a gap for the password, which is asked for by itself.
        [`${template}\nnot-to-be-shown\n`, /127\.0\.0\.1:1\/live[^]*เชื่อมต่อฐานข้อมูลไม่ได้/],
        [`${good}${good}\n`, /วางซ้ำ/],
        [`${template}${template}\n`, /วางซ้ำ/],
        ['postgresql://someone:12#not-to-be-shown@127.0.0.1:1/live\n', /อ่าน connection string ไม่ได้/],
        ['not-to-be-shown\n', /อ่าน connection string ไม่ได้/],
        ['', /อ่าน connection string ไม่ได้/],
    ];
    for (const [typed, says] of attempts) {
        const asked = await grantAdmin(['keeper@example.test'], typed, { ...process.env, DATABASE_DRIVER: 'postgres', DATABASE_URL: '' });
        // The same address may also come from the environment.
        const set = await grantAdmin(['keeper@example.test'], 'not-to-be-shown\n', { ...process.env, DATABASE_DRIVER: 'postgres', DATABASE_URL: typed.split('\n')[0] });
        for (const { code, text } of [asked, set]) {
            assert.equal(code, 1);
            assert.match(text, says);
            assert.doesNotMatch(text, /not-to-be-shown/);
        }
    }
});
test(`database-backed end-to-end recruitment services (${database.DATABASE_DRIVER})`, async (t) => {
    try {
        for (const name of (await readdir('database/migrations')).filter(n => n.endsWith('.sql')).sort())
            for (const statement of (await readFile('database/migrations/' + name, 'utf8')).split(';').map(s => s.trim()).filter(Boolean))
                await query(statement);
        const admin: User = { id: id(), name: 'Test Admin', email: 'admin@example.test', role: 'ADMIN', active: 1, created_at: now() };
        await query('INSERT INTO users(id,name,email,password_hash,role,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$6)', [admin.id, admin.name, admin.email, await hashPassword('AdminPassword123'), admin.role, now()]);
        const teacherResult = await register({ name: 'Teacher One', email: 'teacher@example.test', password: 'TeacherPassword123', role: 'TEACHER', consent: true }, client);
        const teacher = teacherResult.user!;
        const schoolUser = (await register({ name: 'School Owner', email: 'school@example.test', password: 'SchoolPassword123', role: 'SCHOOL', consent: true }, client)).user!;
        const secondSchoolUser = (await register({ name: 'Other Owner', email: 'other@example.test', password: 'SchoolPassword123', role: 'SCHOOL', consent: true }, client)).user!;
        const schoolData = { name: 'โรงเรียนทดสอบสมมติ', province: 'กรุงเทพมหานคร', district: 'บางนา', school_type: 'โรงเรียนเอกชน', about: 'โรงเรียนสมมติสำหรับการทดสอบการรับสมัครครูและการตรวจสอบสิทธิ์', benefits: 'พัฒนาครูและสวัสดิการ', website: '' };
        const schoolId = await saveSchool(schoolUser, schoolData);
        const otherSchoolId = await saveSchool(secondSchoolUser, { ...schoolData, name: 'โรงเรียนทดสอบที่สอง' });
        const { user_id: unusedUser, updated_at: unusedDate, ...baseProfile } = exampleProfile;
        void unusedUser;
        void unusedDate;
        const profileInput = { ...baseProfile, skills: ['Google Classroom'], preferred_provinces: ['กรุงเทพมหานคร'], discoverable: false, open_to_work: true };
        await saveProfile(teacher, profileInput);
        const jobData = { school_id: schoolId, title: 'ครูคณิตศาสตร์ทดสอบ', subject_id: 'math', level: 'ประถมศึกษา', description: 'ร่วมสร้างห้องเรียนที่มีความสุขและส่งเสริมศักยภาพของนักเรียน', requirements: 'ปริญญาตรี', min_years: 0, requires_license: false, salary_min: 20000, salary_max: 35000, job_type: 'งานประจำ', vacancies: 1, skills: ['Google Classroom'], opens_at: new Date(Date.now() - 60000).toISOString(), closes_at: new Date(Date.now() + 86400000).toISOString(), fields: [{ id: 'motivation', label: 'ทำไมจึงสนใจ?', type: 'textarea' as const, required: true }] };
        const jobId = await saveJob(schoolUser, jobData);
        /** A job teachers can apply for now, once the school is verified. */
        const publish = async (title: string, changes: Partial<typeof jobData> = {}) => {
            const published = await saveJob(schoolUser, { ...jobData, title, fields: [], ...changes });
            await setJobStatus(schoolUser, published, 'PUBLISHED');
            return published;
        };
        const isListed = async (listedId: string) => (await listJobs()).some(job => job.id === listedId);
        const applyTo = async (who: User, appliedId: string) => applyToJob(who, { job_id: appliedId, form_version_id: (await getJob(appliedId))!.form_version_id, answers: {}, consent: true });
        /** A teacher ready to apply, signed up from an address of their own so that the sign-up limit is not in the way. */
        const newTeacher = async (name: string, address: string) => {
            const made = (await register({ name, email: `${name.toLowerCase().replaceAll(' ', '-')}@example.test`, password: 'TeacherPassword123', role: 'TEACHER', consent: true }, address)).user!;
            await saveProfile(made, profileInput);
            return made;
        };
        let applicationId = '';
        let interviewId = '';
        let resumeId = '';
        await t.test('registration, lowercased login, opaque session and suspended account checks', async () => { const result = await login({ email: 'TEACHER@EXAMPLE.TEST', password: 'TeacherPassword123' }, client); assert.equal(result.user?.id, teacher.id); assert.equal((await sessionUser(result.token))?.id, teacher.id); assert.equal(await sessionUser('invalid'), null); await assert.rejects(login({ email: teacher.email, password: 'incorrect' }, client), /ไม่ถูกต้อง/); await query('UPDATE users SET active=0 WHERE id=$1', [teacher.id]); assert.equal(await sessionUser(result.token), null); await query('UPDATE users SET active=1 WHERE id=$1', [teacher.id]); await assert.rejects(register({ name: 'Duplicate', email: teacher.email, password: 'TeacherPassword123', role: 'TEACHER', consent: true }, client), /ถูกใช้งานแล้ว/); });
        await t.test('unverified schools can draft but cannot publish', async () => { assert.equal((await getJob(jobId))?.status, 'DRAFT'); await assert.rejects(setJobStatus(schoolUser, jobId, 'PUBLISHED'), /ยืนยัน/); assert.equal((await listJobs()).length, 0); });
        await t.test('school verification PDF is private and approval enables publishing', async () => { const doc = await uploadDocument(schoolUser, new File([new Uint8Array(demoPdf())], 'evidence.pdf', { type: 'application/pdf' })); await assert.rejects(downloadDocument(teacher, doc.id), /ไม่พบเอกสาร/); await submitVerification(schoolUser, schoolId, doc.id, 'เอกสารสมมติสำหรับทดสอบ'); assert.ok((await downloadDocument(admin, doc.id)).bytes.length > 0); await adminAction(admin, { id: schoolId, action: 'verify' }); await setJobStatus(schoolUser, jobId, 'PUBLISHED'); assert.equal((await listJobs()).length, 1); });
        await t.test('the search text finds a job by any words about it', async () => {
            const found = async (q: string) => (await listJobs({ q })).length;
            for (const q of ['คณิตศาสตร์', 'กรุงเทพมหานคร', 'กทม.', 'บางนา', 'ประถม', 'ครู คณิตศาสตร์', 'ครูคณิตกรุงเทพ', 'ทดสอบสมมติ คณิต', 'MATH'])
                assert.equal(await found(q), 1, q);
            for (const q of ['เชียงใหม่', 'คณิตศาสตร์ เชียงใหม่', 'ครูอังกฤษ', '%', '_', '!', "'"])
                assert.equal(await found(q), 0, q);
        });
        await t.test('a minimum salary keeps the jobs that start there, and on request those that may pay it', async () => {
            const ids: string[] = [];
            const posts: [string, number | null, number | null][] = [['ตามตกลง', null, null], ['เริ่มพอดี', 50000, 60000], ['เริ่มสูงกว่า', 60000, 80000], ['อาจได้ถึง', 40000, 50000], ['ไม่ถึง', 30000, 49999]];
            for (const [title, salary_min, salary_max] of posts) {
                ids.push(await saveJob(schoolUser, { ...jobData, title, salary_min, salary_max }));
                await setJobStatus(schoolUser, ids.at(-1)!, 'PUBLISHED');
            }
            const titles = async (filters: JobFilters) => (await listJobs(filters)).filter(job => ids.includes(job.id)).map(job => job.title).sort();
            assert.deepEqual(await titles({ salary: '50000' }), ['เริ่มพอดี', 'เริ่มสูงกว่า']);
            assert.deepEqual(await titles({ salary: '50000', mayPay: '1' }), ['ตามตกลง', 'อาจได้ถึง', 'เริ่มพอดี', 'เริ่มสูงกว่า'].sort());
            assert.equal((await titles({ mayPay: '1' })).length, posts.length);
            // One query counts several searches, each the way listJobs finds them.
            const searches: JobFilters[] = [{}, { salary: '50000' }, { salary: '50000', mayPay: '1' }, { q: 'คณิต', province: 'ไม่มีจังหวัดนี้' }, { q: 'ครู ทดสอบ', level: 'ประถมศึกษา' }];
            assert.deepEqual(await countJobs(searches), await Promise.all(searches.map(async search => (await listJobs(search)).length)));
            assert.deepEqual(await countJobs([]), []);
            assert.deepEqual((await openSubjects(4)).map(subject => subject.name), ['คณิตศาสตร์']);
            for (const id of ids)
                await setJobStatus(schoolUser, id, 'CLOSED');
        });
        await t.test('a filter takes several values, and every option says how many openings it would show', async () => {
            const ids: string[] = [];
            const posts = [['math', 'ประถมศึกษา', 'งานประจำ', 20000], ['math', 'มัธยมศึกษาตอนต้น', 'สัญญาจ้าง', 30000], ['science', 'ประถมศึกษา', 'งานประจำ', 34999], ['art', 'ประถมศึกษา', 'งานประจำ', 60000], ['art', 'ปฐมวัย', 'งานประจำ', null], ['art', 'ปฐมวัย', 'งานประจำ', 15000]] as const;
            for (const [subject_id, level, job_type, salary_min] of posts) {
                ids.push(await saveJob(schoolUser, { ...jobData, title: 'ครูตัวกรอง', subject_id, level, job_type, salary_min, salary_max: salary_min && salary_min + 10000 }));
                await setJobStatus(schoolUser, ids.at(-1)!, 'PUBLISHED');
            }
            const q = 'ตัวกรอง', count = async (filters: JobFilters) => (await listJobs({ q, ...filters })).length;
            assert.equal(await count({ subject: 'math' }), 2);
            assert.equal(await count({ subject: 'math,science' }), 3);
            assert.equal(await count({ subject: 'math,no-such-subject' }), 2);
            assert.equal(await count({ subject: 'no-such-subject' }), 0);
            assert.equal(await count({ subject: 'math,science', level: 'ประถมศึกษา,ปฐมวัย' }), 2);
            const subjects = ['math', 'science', 'art'];
            for (const filters of [{}, { subject: 'math,art', type: 'งานประจำ' }, { level: 'ประถมศึกษา', salary: '30000', mayPay: '1' }] as JobFilters[]) {
                const facets = await jobFacets({ q, ...filters }, subjects);
                assert.equal(facets.anySubject, await count({ ...filters, subject: '' }));
                for (const subject of subjects)
                    assert.equal(facets.subject[subject], await count({ ...filters, subject }), subject);
                for (const level of ['ปฐมวัย', 'ประถมศึกษา', 'อาชีวศึกษา'])
                    assert.equal(facets.level[level], await count({ ...filters, level }), level);
                assert.equal(facets.type['สัญญาจ้าง'], await count({ ...filters, type: 'สัญญาจ้าง' }));
                assert.equal(facets.experience, await count({ ...filters, experience: 'new' }));
                assert.equal(facets.license, await count({ ...filters, license: 'no' }));
            }
            // 15,000 is below the first step; an opening that names no pay is in no bar.
            assert.deepEqual((await jobFacets({ q }, [])).salary, [1, 1, 0, 2, 0, 0, 0, 1]);
            for (const id of ids)
                await setJobStatus(schoolUser, id, 'CLOSED');
        });
        await t.test('sorting by salary puts the best paid first and jobs without a stated salary last', async () => {
            const posts = [['ไม่ระบุ', null, null], ['ถึง 30000', 20000, 30000], ['ถึง 50000', 20000, 50000]] as const;
            const ids: string[] = [];
            for (const [title, salary_min, salary_max] of posts) {
                ids.push(await saveJob(schoolUser, { ...jobData, title, salary_min, salary_max }));
                await setJobStatus(schoolUser, ids.at(-1)!, 'PUBLISHED');
            }
            const order = (await listJobs({ sort: 'salary' })).filter(job => ids.includes(job.id)).map(job => job.title);
            for (const jobId of ids)
                await setJobStatus(schoolUser, jobId, 'CLOSED');
            assert.deepEqual(order, ['ถึง 50000', 'ถึง 30000', 'ไม่ระบุ']);
        });
        await t.test('archiving an unpublished draft never gives it a public publication timestamp', async () => { const draftId = await saveJob(schoolUser, { ...jobData, title: 'Private draft' }); await setJobStatus(schoolUser, draftId, 'ARCHIVED'); assert.equal((await getJob(draftId))?.published_at, null); });
        await t.test('live job requirements and form versions are immutable', async () => { await assert.rejects(saveJob(schoolUser, { ...jobData, title: 'Changed' }, jobId), /ฉบับร่าง/); const job = await getJob(jobId); assert.equal((await getFields(job!.form_version_id))[0].label, 'ทำไมจึงสนใจ?'); });
        await t.test('required answers, current form version and minimum profile are validated', async () => { const job = (await getJob(jobId))!; await assert.rejects(applyToJob(teacher, { job_id: jobId, form_version_id: job.form_version_id, answers: {}, consent: true }), /กรุณาตอบ/); await assert.rejects(applyToJob(teacher, { job_id: jobId, form_version_id: 'stale-version', answers: { motivation: 'test' }, consent: true }), /แบบฟอร์ม/); await saveProfile(teacher, { ...profileInput, university: '' }); await assert.rejects(applyToJob(teacher, { job_id: jobId, form_version_id: job.form_version_id, answers: { motivation: 'test' }, consent: true }), /ประวัติการศึกษา/); await saveProfile(teacher, profileInput); });
        await t.test('concurrent submission creates exactly one application, history and notification', async () => { const resume = await uploadDocument(teacher, new File([new Uint8Array(demoPdf())], 'resume.pdf', { type: 'application/pdf' })); resumeId = resume.id; await saveProfile(teacher, { ...profileInput, resume_id: resumeId }); const job = (await getJob(jobId))!; const data = { job_id: jobId, form_version_id: job.form_version_id, answers: { motivation: 'I love teaching' }, consent: true }; const results = await Promise.allSettled([applyToJob(teacher, data), applyToJob(teacher, data)]); assert.equal(results.filter(r => r.status === 'fulfilled').length, 1); applicationId = (results.find(r => r.status === 'fulfilled') as PromiseFulfilledResult<string>).value; assert.equal((await query('SELECT id FROM applications WHERE teacher_id=$1 AND job_id=$2', [teacher.id, jobId])).length, 1); assert.equal((await applicationTimeline(applicationId)).length, 1); assert.equal((await query("SELECT id FROM notifications WHERE user_id=$1 AND title='ส่งใบสมัครสำเร็จ'", [teacher.id])).length, 1); });
        await t.test('application snapshot and answers survive profile changes', async () => { await saveProfile(teacher, { ...profileInput, phone: '0899999999', resume_id: null }); const snapshot = JSON.parse((await getApplication(applicationId))!.snapshot); assert.equal(snapshot.profile.phone, exampleProfile.phone); assert.equal(snapshot.profile.resume_id, resumeId); assert.equal(snapshot.fields[0].label, 'ทำไมจึงสนใจ?'); assert.equal(JSON.parse((await getApplication(applicationId))!.answers).motivation, 'I love teaching'); });
        await t.test('organization isolation covers applicants, jobs, notes and private documents', async () => { await assert.rejects(authorizedApplication(secondSchoolUser, applicationId), /ไม่พบข้อมูล/); await assert.rejects(setJobStatus(secondSchoolUser, jobId, 'PAUSED'), /ไม่พบข้อมูล/); await assert.rejects(addNote(secondSchoolUser, applicationId, 'private note'), /ไม่พบข้อมูล/); await assert.rejects(downloadDocument(secondSchoolUser, resumeId), /ไม่พบเอกสาร/); assert.ok((await downloadDocument(schoolUser, resumeId)).bytes.length > 0); await assert.rejects(downloadDocument(admin, resumeId), /ไม่พบเอกสาร/); });
        await t.test('internal notes require school membership and stay separate from applicant history', async () => { await addNote(schoolUser, applicationId, 'Team only'); await assert.rejects(addNote(teacher, applicationId, 'Teacher note'), /บัญชีโรงเรียน/); assert.equal((await applicationNotes(applicationId))[0].body, 'Team only'); assert.ok(!(await applicationTimeline(applicationId)).some(h => h.message.includes('Team only'))); });
        await t.test('school cannot skip stages; teacher cannot manage school pipeline', async () => { await assert.rejects(setApplicationStatus(schoolUser, applicationId, 'HIRED'), /เปลี่ยนสถานะ/); await assert.rejects(setApplicationStatus(teacher, applicationId, 'UNDER_REVIEW'), /เปลี่ยนสถานะ/); await setApplicationStatus(schoolUser, applicationId, 'UNDER_REVIEW'); await setApplicationStatus(schoolUser, applicationId, 'SHORTLISTED'); });
        await t.test('interview invitation, acceptance, cancellation and rescheduling preserve state', async () => { interviewId = await scheduleInterview(schoolUser, { application_id: applicationId, starts_at: new Date(Date.now() + 3600000).toISOString(), mode: 'ONLINE', location: 'https://meet.example.test/test', details: 'Prepare one lesson' }); assert.equal((await getApplication(applicationId))?.status, 'INTERVIEW_SCHEDULED'); await respondInterview(teacher, interviewId, 'ACCEPTED'); await assert.rejects(respondInterview(schoolUser, interviewId, 'COMPLETED'), /ยังไม่ถึง/); await respondInterview(teacher, interviewId, 'RESCHEDULE_REQUESTED'); interviewId = await scheduleInterview(schoolUser, { application_id: applicationId, starts_at: new Date(Date.now() + 7200000).toISOString(), mode: 'ONSITE', location: 'ห้องประชุมโรงเรียน', details: '' }); const live = await query("SELECT id FROM interviews WHERE application_id=$1 AND status IN ('SCHEDULED','ACCEPTED','RESCHEDULE_REQUESTED')", [applicationId]); assert.equal(live.length, 1); });
        await t.test('interview completion, offer and hire form a valid pipeline', async () => { await query('UPDATE interviews SET starts_at=$1 WHERE id=$2', [new Date(Date.now() - 60000).toISOString(), interviewId]); await respondInterview(schoolUser, interviewId, 'COMPLETED'); await setApplicationStatus(schoolUser, applicationId, 'OFFERED'); await setApplicationStatus(schoolUser, applicationId, 'HIRED'); assert.equal((await getApplication(applicationId))?.status, 'HIRED'); assert.equal((await getJob(jobId))?.status, 'CLOSED'); await assert.rejects(setApplicationStatus(teacher, applicationId, 'WITHDRAWN'), /เปลี่ยนสถานะ/); });
        await t.test('filled vacancies reject applications and concurrent hires never exceed capacity', async () => {
            const second = (await register({ name: 'Second Teacher', email: 'second@example.test', password: 'TeacherPassword123', role: 'TEACHER', consent: true }, client)).user!;
            await saveProfile(second, { ...profileInput, subject_id: 'english' });
            const job = (await getJob(jobId))!;
            await assert.rejects(applyToJob(second, { job_id: jobId, form_version_id: job.form_version_id, answers: { motivation: 'test' }, consent: true }), /ปิดรับ/);
            const raceJobId = await saveJob(schoolUser, { ...jobData, fields: [] });
            await setJobStatus(schoolUser, raceJobId, 'PUBLISHED');
            const raceJob = (await getJob(raceJobId))!;
            const a = await applyToJob(teacher, { job_id: raceJobId, form_version_id: raceJob.form_version_id, answers: {}, consent: true });
            const b = await applyToJob(second, { job_id: raceJobId, form_version_id: raceJob.form_version_id, answers: {}, consent: true });
            await query("UPDATE applications SET status='OFFERED' WHERE id IN ($1,$2)", [a, b]);
            const results = await Promise.allSettled([setApplicationStatus(schoolUser, a, 'HIRED'), setApplicationStatus(schoolUser, b, 'HIRED')]);
            assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
            assert.equal(Number((await query<{
                count: number;
            }>("SELECT COUNT(*) AS count FROM applications WHERE job_id=$1 AND status='HIRED'", [raceJobId]))[0].count), 1);
        });
        await t.test('a teacher takes up an offer, once there is a place, and the school hears of it', async () => {
            const offered = async (vacancies: number, ...teachers: (typeof teacher)[]) => {
                const offerJobId = await saveJob(schoolUser, { ...jobData, title: `ข้อเสนอ ${vacancies}`, vacancies, fields: [] });
                await setJobStatus(schoolUser, offerJobId, 'PUBLISHED');
                const { form_version_id } = (await getJob(offerJobId))!;
                const ids: string[] = [];
                for (const one of teachers)
                    ids.push(await applyToJob(one, { job_id: offerJobId, form_version_id, answers: {}, consent: true }));
                return { offerJobId, ids };
            };
            const third = (await register({ name: 'Third Teacher', email: 'third@example.test', password: 'TeacherPassword123', role: 'TEACHER', consent: true }, client)).user!;
            await saveProfile(third, profileInput);
            const { offerJobId, ids: [mine, theirs] } = await offered(1, teacher, third);
            await assert.rejects(setApplicationStatus(teacher, mine, 'HIRED'), /เปลี่ยนสถานะ/);
            await query("UPDATE applications SET status='OFFERED' WHERE id IN ($1,$2)", [mine, theirs]);
            await assert.rejects(setApplicationStatus(third, mine, 'HIRED'), /ไม่พบใบสมัคร/);
            await query('UPDATE schools SET active=0 WHERE id=$1', [schoolId]);
            await assert.rejects(setApplicationStatus(teacher, mine, 'HIRED'), /ระงับ/);
            await query('UPDATE schools SET active=1 WHERE id=$1', [schoolId]);
            // Two offers for one place: whoever answers first has it.
            const answers = await Promise.allSettled([setApplicationStatus(teacher, mine, 'HIRED'), setApplicationStatus(third, theirs, 'HIRED')]);
            assert.deepEqual(answers.map(a => a.status).sort(), ['fulfilled', 'rejected']);
            const [won, lost] = answers[0].status === 'fulfilled' ? [mine, theirs] : [theirs, mine];
            assert.match(String((answers.find(a => a.status === 'rejected') as PromiseRejectedResult).reason), /ครบจำนวน/);
            assert.deepEqual([(await getApplication(won))?.status, (await getApplication(lost))?.status], ['HIRED', 'OFFERED']);
            assert.equal((await getJob(offerJobId))?.status, 'CLOSED');
            assert.ok((await applicationTimeline(won)).some(entry => entry.status === 'HIRED' && entry.message === 'คุณครูตอบรับข้อเสนอ'));
            const heard = (await getNotifications(schoolUser.id)).filter(n => n.title === 'คุณครูตอบรับข้อเสนอจ้างแล้ว');
            assert.deepEqual(heard.map(n => n.href), [`/school/applicants/${won}`]);
            // The one who was too late can still say no.
            await setApplicationStatus(lost === mine ? teacher : third, lost, 'OFFER_DECLINED');
            assert.equal((await getApplication(lost))?.status, 'OFFER_DECLINED');
        });
        await t.test('degree, license and deadline checks are enforced at actual submission', async () => { const strictId = await saveJob(schoolUser, { ...jobData, requires_license: true, min_degree: 'ปริญญาโท', fields: [] }); await setJobStatus(schoolUser, strictId, 'PUBLISHED'); const strict = (await getJob(strictId))!; const data = { job_id: strictId, form_version_id: strict.form_version_id, answers: {}, consent: true }; await assert.rejects(applyToJob(teacher, data), /คุณวุฒิขั้นต่ำ/); await saveProfile(teacher, { ...profileInput, degree: 'ปริญญาโท', license: 'NONE' }); await assert.rejects(applyToJob(teacher, data), /ใบอนุญาต/); await saveProfile(teacher, { ...profileInput, degree: 'ปริญญาโท' }); await query('UPDATE job_posts SET opens_at=$1,closes_at=$2 WHERE id=$3', [new Date(Date.now() - 86400000).toISOString(), new Date(Date.now() - 1000).toISOString(), strictId]); await assert.rejects(applyToJob(teacher, data), /ปิดรับหรือหมดเขต/); await saveProfile(teacher, profileInput); });
        await t.test('privacy gates independent candidate discovery', async () => { assert.equal((await discoverCandidates(schoolUser)).some(c => c.user_id === teacher.id), false); await saveProfile(teacher, { ...profileInput, discoverable: true }); const discovered = (await discoverCandidates(schoolUser)).find(c => c.user_id === teacher.id)!; assert.ok(discovered); assert.equal('phone' in discovered, false); assert.equal('email' in discovered, false); assert.equal('resume_id' in discovered, false); await saveProfile(teacher, { ...profileInput, discoverable: true, open_to_work: false }); assert.equal((await discoverCandidates(schoolUser)).some(c => c.user_id === teacher.id), false); });
        await t.test('candidate search ranks every teacher a school can find, however many there are', async () => {
            const crowd = Array.from({ length: 101 }, (_, index) => `crowd-${index}`), best = crowd[100];
            await transaction(async () => {
                for (const [index, userId] of crowd.entries()) {
                    await query("INSERT INTO users(id,email,name,password_hash,role,created_at,updated_at) VALUES($1,$2,$3,'-','TEACHER',$4,$4)", [userId, `${userId}@example.test`, `Teacher ${index}`, now()]);
                    // Everyone but the last teaches another subject at another level, so has 65 points of 100.
                    await query("INSERT INTO teacher_profiles(user_id,phone,province,subject_id,level,years,license,license_expires,degree,skills,preferred_provinces,expected_salary,discoverable,open_to_work,updated_at) VALUES($1,'0800000000','กรุงเทพมหานคร',$2,$3,3,'VALID','2099-12-31','ปริญญาตรี','[\"Google Classroom\"]','[]',25000,1,1,$4)",
                        [userId, userId === best ? 'math' : 'english', userId === best ? 'ประถมศึกษา' : 'ปฐมวัย', new Date(Date.UTC(2026, 0, 1, 0, index === 50 ? 500 : index)).toISOString()]);
                }
            });
            const ranked = await discoverCandidates(schoolUser, (await getJob(jobId))!);
            assert.deepEqual([ranked.length, ranked[0].user_id, ranked[0].score, ranked[1].score, ranked.at(-1)!.score], [101, best, 100, 65, 65]);
            // Among equals, and without a job to compare with, whoever looked after their profile last comes first.
            const latest = [best, ...crowd.slice(0, 100).reverse()].filter(userId => userId !== 'crowd-50');
            assert.deepEqual(ranked.map(c => c.user_id), [best, 'crowd-50', ...latest.slice(1)]);
            const unranked = await discoverCandidates(schoolUser);
            assert.deepEqual(unranked.map(c => c.user_id), ['crowd-50', ...latest]);
            assert.equal(unranked[0].score, null);
            // A school reads this much about a teacher who has not applied, and no more.
            assert.deepEqual(Object.keys(ranked[0]).sort(), ['headline', 'level', 'name', 'province', 'score', 'subject_id', 'subject_name', 'user_id', 'years']);
            await query("UPDATE teacher_profiles SET discoverable=0 WHERE user_id LIKE 'crowd-%'");
        });
        await t.test('a school invites a teacher it can find to an open job, once', async () => {
            const invited = await saveJob(schoolUser, { ...jobData, title: 'ครูคณิตศาสตร์ที่ชวนสมัคร' });
            const findable = (await register({ name: 'Findable Teacher', email: 'findable@example.test', password: 'TeacherPassword123', role: 'TEACHER', consent: true }, client)).user!;
            const invite = (teacherId = findable.id, by = schoolUser) => inviteToApply(by, invited, teacherId);
            await saveProfile(findable, { ...profileInput, discoverable: true });
            await assert.rejects(invite(), /เปิดรับสมัคร/);
            await setJobStatus(schoolUser, invited, 'PUBLISHED');
            // Only teachers who let schools find them, and only by the school whose job it is.
            await saveProfile(findable, { ...profileInput, discoverable: false });
            await assert.rejects(invite(), /ไม่พบคุณครู/);
            await saveProfile(findable, { ...profileInput, discoverable: true });
            await assert.rejects(invite(findable.id, secondSchoolUser), /ไม่พบ/);
            await assert.rejects(invite(findable.id, teacher), /โรงเรียน/);
            assert.deepEqual(await invitedTeachers(invited), []);

            const tries = await Promise.allSettled([invite(), invite()]);
            assert.deepEqual(tries.map(t => t.status).sort(), ['fulfilled', 'rejected']);
            assert.deepEqual(await invitedTeachers(invited), [findable.id]);
            const [letter, ...others] = (await getNotifications(findable.id)).filter(n => n.href === '/jobs/' + invited);
            assert.equal(others.length, 0);
            assert.match(letter.body, /โรงเรียนทดสอบสมมติ.*ครูคณิตศาสตร์ที่ชวนสมัคร/);
            // Being told about another matter of the same job is not an invitation, and an applicant needs none.
            await applyToJob(findable, { job_id: invited, form_version_id: (await getJob(invited))!.form_version_id, answers: { motivation: 'พัฒนานักเรียน' }, consent: true });
            await query('DELETE FROM notifications WHERE user_id=$1', [findable.id]);
            await assert.rejects(invite(), /สมัครงานนี้แล้ว/);
            await setJobStatus(schoolUser, invited, 'CLOSED');
        });
        await t.test('the command makes an account of its own an administrator, and only after a yes', async () => {
            const [{ user, token }, { user: bare }] = [await register({ name: 'ผู้ดูแลคนใหม่', email: 'keeper@example.test', password: 'KeeperPassword123', role: 'TEACHER', consent: true }, '203.0.113.20'), await register({ name: 'Suspended Teacher', email: 'suspended@example.test', password: 'KeeperPassword123', role: 'TEACHER', consent: true }, '203.0.113.20')];
            const role = async (userId: string) => (await query<{ role: string }>('SELECT role FROM users WHERE id=$1', [userId]))[0].role;
            const refused = async (args: string[], reason: RegExp) => { const { code, text } = await grantAdmin(args, 'y\n'); assert.match(text, reason); assert.equal(code, 1); };

            await refused(['nobody@example.test'], /ไม่พบบัญชี/);
            await refused(['keeper@example.test', '--yes'], /npm run admin:grant/);
            // Whoever runs a school or has applied for a job would lose the way to them.
            await refused([schoolUser.email], /โรงเรียน/);
            await refused([teacher.email], /ใบสมัคร/);
            await query('UPDATE users SET active=0 WHERE id=$1', [bare!.id]);
            await refused(['suspended@example.test'], /ระงับ/);
            assert.deepEqual([await role(schoolUser.id), await role(teacher.id), await role(bare!.id)], ['SCHOOL', 'TEACHER', 'TEACHER']);

            // It says whose account this is before it asks, and anything but a yes changes nothing.
            for (const answer of ['n\n', '\n', '', 'yy\n']) {
                const shown = await grantAdmin(['keeper@example.test'], answer);
                assert.equal(shown.code, 0);
                assert.match(shown.text, /ผู้ดูแลคนใหม่[^]*ไม่ได้เปลี่ยนอะไร/);
                assert.equal(await role(user!.id), 'TEACHER');
            }

            await query('UPDATE teacher_profiles SET discoverable=1 WHERE user_id=$1', [user!.id]);
            assert.equal((await grantAdmin([], ' Keeper@Example.test \ny\n')).code, 0);
            assert.equal(await role(user!.id), 'ADMIN');
            assert.equal((await getProfile(user!.id))!.discoverable, 0, 'schools no longer find the account among teachers');
            assert.equal(await sessionUser(token), null, 'whoever was signed in signs in again');
            const keeper = (await login({ email: 'keeper@example.test', password: 'KeeperPassword123' }, '203.0.113.20')).user!;
            await adminAction(keeper, { action: 'restore-user', id: bare!.id });

            // Doing it again is no mistake and leaves no second trace.
            const again = await grantAdmin(['keeper@example.test'], 'y\n');
            assert.deepEqual([again.code, /อยู่แล้ว/.test(again.text)], [0, true]);
            assert.deepEqual((await query<{ actor_id: string | null }>("SELECT actor_id FROM audit_logs WHERE action='ADMIN_GRANTED' AND entity_id=$1", [user!.id])).map(row => row.actor_id), [null]);
        });
        await t.test('recruiters can screen but cannot change organization or publish jobs', async () => { const recruiter = (await register({ name: 'Recruiter', email: 'hr@example.test', password: 'RecruiterPassword123', role: 'SCHOOL', consent: true }, client)).user!; await query("INSERT INTO school_members(school_id,user_id,role) VALUES($1,$2,'RECRUITER')", [schoolId, recruiter.id]); assert.equal((await authorizedApplication(recruiter, applicationId)).id, applicationId); await assert.rejects(saveSchool(recruiter, schoolData, schoolId), /ผู้ดูแลโรงเรียน/); await assert.rejects(setJobStatus(recruiter, jobId, 'CLOSED'), /ผู้ดูแลโรงเรียน/); await query('DELETE FROM school_members WHERE user_id=$1', [recruiter.id]); await assert.rejects(authorizedApplication(recruiter, applicationId), /ไม่พบข้อมูล/); });
        await t.test('a job with every place taken refuses applications even while its post is still up', async () => {
            const full = await publish('ครูที่รับครบแล้วแต่ประกาศยังอยู่');
            const hired = await applyTo(await newTeacher('Hired Already', '203.0.113.31'), full);
            const late = await newTeacher('One Too Late', '203.0.113.31');
            await query("UPDATE applications SET status='HIRED' WHERE id=$1", [hired]);
            assert.equal((await getJob(full))?.status, 'PUBLISHED');
            await assert.rejects(applyTo(late, full), /ครบจำนวน/);
            await setJobStatus(schoolUser, full, 'CLOSED');
        });
        await t.test('an application that ends calls off its interview and the other side hears of it', async () => {
            const candidate = await newTeacher('Interview Candidate', '203.0.113.32');
            const ended = async (by: User, status: 'REJECTED' | 'WITHDRAWN') => {
                const post = await publish(`ครูที่นัดแล้ว ${status}`), application = await applyTo(candidate, post);
                await setApplicationStatus(schoolUser, application, 'UNDER_REVIEW');
                await setApplicationStatus(schoolUser, application, 'SHORTLISTED');
                await scheduleInterview(schoolUser, { application_id: application, starts_at: new Date(Date.now() + 3600000).toISOString(), mode: 'ONSITE', location: 'ห้องประชุมโรงเรียน', details: '' });
                await setApplicationStatus(by, application, status);
                await setJobStatus(schoolUser, post, 'CLOSED');
                assert.deepEqual((await applicationInterviews(application)).map(interview => interview.status), ['CANCELLED'], status);
                return application;
            };
            const rejected = await ended(schoolUser, 'REJECTED');
            assert.deepEqual((await getNotifications(candidate.id)).filter(n => n.href === `/teacher/applications/${rejected}` && n.title === 'สถานะใบสมัครเปลี่ยนแปลง').map(n => n.body).sort(),
                ['ครูที่นัดแล้ว REJECTED: กำลังพิจารณา', 'ครูที่นัดแล้ว REJECTED: ผ่านการคัดกรอง', 'ครูที่นัดแล้ว REJECTED: ไม่ผ่านการคัดเลือก']);
            const withdrawn = await ended(candidate, 'WITHDRAWN');
            assert.deepEqual((await getNotifications(schoolUser.id)).filter(n => n.href === `/school/applicants/${withdrawn}`).map(n => n.title).sort(), ['ถอนใบสมัคร', 'มีผู้สมัครใหม่']);
        });
        await t.test('editing a draft gives its applicants the new questions and keeps the old version', async () => {
            const question = (label: string) => [{ id: 'q', label, type: 'text' as const, required: true }];
            const draft = await saveJob(schoolUser, { ...jobData, title: 'ฉบับร่างที่แก้คำถาม', fields: question('คำถามเดิม') });
            const before = (await getJob(draft))!.form_version_id;
            await saveJob(schoolUser, { ...jobData, title: 'ฉบับร่างที่แก้คำถาม', fields: question('คำถามใหม่') }, draft);
            const after = (await getJob(draft))!.form_version_id;
            assert.deepEqual([(await getFields(before))[0].label, (await getFields(after))[0].label], ['คำถามเดิม', 'คำถามใหม่']);
        });
        await t.test('an administrator takes a job off the site, and the log says who did it and why', async () => {
            const post = await publish('ประกาศที่แอดมินพัก');
            assert.equal(await isListed(post), true);
            await adminAction(admin, { action: 'pause-job', id: post, note: 'ตรวจสอบเงินเดือน' });
            assert.deepEqual([(await getJob(post))?.status, await isListed(post)], ['PAUSED', false]);
            assert.deepEqual(await query("SELECT actor_id,action,detail FROM audit_logs WHERE entity_id=$1 AND action LIKE 'ADMIN%'", [post]), [{ actor_id: admin.id, action: 'ADMIN_PAUSE-JOB', detail: 'ตรวจสอบเงินเดือน' }]);
            await setJobStatus(schoolUser, post, 'CLOSED');
        });
        await t.test('a session ends when it expires, and for good when the account is suspended', async () => {
            const signIn = async () => (await login({ email: 'interview-candidate@example.test', password: 'TeacherPassword123' }, '203.0.113.33'));
            const expired = await signIn(), suspended = await signIn(), userId = expired.user!.id;
            assert.deepEqual([(await sessionUser(expired.token))?.id, (await sessionUser(suspended.token))?.id], [userId, userId]);
            await query('UPDATE sessions SET expires_at=$1 WHERE id=$2', [new Date(Date.now() - 1000).toISOString(), tokenHash(expired.token)]);
            assert.equal(await sessionUser(expired.token), null);
            assert.equal((await sessionUser(suspended.token))?.id, userId, 'the other session goes on');
            await adminAction(admin, { action: 'suspend-user', id: userId });
            await adminAction(admin, { action: 'restore-user', id: userId });
            assert.equal(await sessionUser(suspended.token), null, 'a restored account signs in again');
        });
        await t.test('suspended schools disappear from public search and lose internal access', async () => {
            const post = await publish('ครูของโรงเรียนที่ถูกระงับ');
            assert.equal(await isListed(post), true);
            await adminAction(admin, { action: 'suspend-school', id: schoolId });
            assert.equal(await isListed(post), false);
            await assert.rejects(authorizedApplication(schoolUser, applicationId), /ระงับ/);
            await assert.rejects(downloadDocument(schoolUser, resumeId), /ไม่พบเอกสาร/);
            await adminAction(admin, { action: 'restore-school', id: schoolId });
            assert.equal(await isListed(post), true);
            await setJobStatus(schoolUser, post, 'CLOSED');
        });
        await t.test('school sign-up registers the school, which needs its profile before verification', async () => {
            const owner = (await register({ name: 'Signup Owner', email: 'signup-school@example.test', password: 'SchoolPassword123', role: 'SCHOOL', consent: true, school: { name: 'โรงเรียนลงทะเบียนทดสอบ', province: 'นครปฐม', school_type: 'โรงเรียนรัฐบาล' } }, client)).user!;
            const membership = (await getSchoolMembership(owner.id))!;
            assert.equal(membership.role, 'OWNER');
            const school = (await getSchool(membership.school_id))!;
            assert.deepEqual([school.name, school.province, school.school_type, school.verification, school.district], ['โรงเรียนลงทะเบียนทดสอบ', 'นครปฐม', 'โรงเรียนรัฐบาล', 'DRAFT', '']);
            const evidence = await uploadDocument(owner, new File([new Uint8Array(demoPdf())], 'evidence.pdf', { type: 'application/pdf' }));
            await assert.rejects(submitVerification(owner, school.id, evidence.id, ''), /อำเภอและข้อมูลแนะนำโรงเรียน/);
            await assert.rejects(saveSchool(owner, schoolData), /มีโรงเรียนแล้ว/);
            await saveSchool(owner, { ...schoolData, name: school.name, province: school.province, school_type: school.school_type }, school.id);
            await submitVerification(owner, school.id, evidence.id, '');
            assert.equal((await getSchool(school.id))?.verification, 'PENDING');
            // Asking for more has to say what is missing.
            await assert.rejects(adminAction(admin, { action: 'needs-info', id: school.id, note: '  สั้น  ' }), /ระบุข้อมูล/);
            assert.equal((await getSchool(school.id))?.verification, 'PENDING');
            await adminAction(admin, { action: 'needs-info', id: school.id, note: 'ขอใบอนุญาตจัดตั้งโรงเรียน' });
            const asked = (await getSchool(school.id))!;
            assert.deepEqual([asked.verification, asked.verification_note], ['NEEDS_INFO', 'ขอใบอนุญาตจัดตั้งโรงเรียน']);
        });
        await t.test('identity changes require renewed verification', async () => {
            const post = await publish('ครูของโรงเรียนที่เปลี่ยนชื่อ'), draft = await saveJob(schoolUser, { ...jobData, title: 'ฉบับร่างของโรงเรียนที่เปลี่ยนชื่อ' });
            assert.equal(await isListed(post), true);
            await saveSchool(schoolUser, { ...schoolData, name: 'โรงเรียนชื่อใหม่ทดสอบ' }, schoolId);
            assert.equal((await getSchool(schoolId))?.verification, 'NEEDS_INFO');
            assert.deepEqual([(await getJob(post))?.status, await isListed(post)], ['PUBLISHED', false]);
            await assert.rejects(setJobStatus(schoolUser, draft, 'PUBLISHED'), /ผ่านการยืนยัน/);
        });
        await t.test('a rate limit counts every request, however many arrive at once, and starts again with the next window', async () => {
            const allowedOfTwenty = async () => {
                const tries = await Promise.allSettled(Array.from({ length: 20 }, () => rateLimit('test-limit', 5, 15)));
                for (const refused of tries.filter(result => result.status === 'rejected'))
                    assert.match(String(refused.reason), /คำขอมากเกินไป/);
                return tries.filter(result => result.status === 'fulfilled').length;
            };
            assert.equal(await allowedOfTwenty(), 5);
            await assert.rejects(rateLimit('test-limit', 5, 15), /คำขอมากเกินไป/);
            await query('UPDATE login_limits SET locked_until=$1 WHERE id=$2', [new Date(Date.now() - 1000).toISOString(), 'test-limit']);
            assert.equal(await allowedOfTwenty(), 5);
        });
        await t.test('a transaction that fails leaves nothing behind', async () => {
            await assert.rejects(transaction(async () => {
                await audit(admin.id, 'NEVER_HAPPENED', schoolId);
                throw new Error('stopped halfway');
            }), /stopped halfway/);
            assert.deepEqual(await query("SELECT id FROM audit_logs WHERE action='NEVER_HAPPENED'"), []);
        });
        await t.test('a school account belongs to its own school only', async () => {
            assert.equal((await requireMembership(secondSchoolUser, otherSchoolId)).role, 'OWNER');
            await assert.rejects(requireMembership(secondSchoolUser, schoolId), /ไม่พบข้อมูล/);
        });
        await t.test('file validation rejects disguised and oversized uploads', async () => { await assert.rejects(uploadDocument(teacher, new File(['not a pdf'], 'fake.pdf', { type: 'application/pdf' })), /ไม่ใช่ PDF/); await assert.rejects(uploadDocument(teacher, new File(['hi'], 'malware.html', { type: 'text/html' })), /PDF เท่านั้น/); await assert.rejects(uploadDocument(teacher, new File([new Uint8Array(6 * 1024 * 1024)], 'huge.pdf', { type: 'application/pdf' })), /5 MB/); });
    }
    finally {
        await closeDatabase();
        for (const suffix of database.SQLITE_PATH ? ['', '-wal', '-shm'] : [])
            await rm(database.SQLITE_PATH + suffix, { force: true });
        await rm(process.env.PRIVATE_DOCUMENT_DIR!, { force: true, recursive: true });
    }
});
