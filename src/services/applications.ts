import { query, transaction, id, now } from '../lib/db.ts';
import { assert, isUniqueError, AppError } from '../lib/errors.ts';
import { getJob, getProfile, getFields, getApplication, getSchoolMembership, getSchool, invitationsToday, invitedTeachers, INVITATION, countHired } from '../repositories/index.ts';
import type { User, ApplicationStatus, ApplicationView, Interview, JobView, Profile } from '../lib/types.ts';
import { json } from '../lib/types.ts';
import { applySchema, interviewSchema } from '../schemas/index.ts';
import { applicationMissing, INVITES_PER_DAY, isJobOpen, canTransition, interviewAnswers, offerProblem, stepProblem, validLicense, meetsDegree } from './rules.ts';
import { matchJob, type Scored } from './matching.ts';
import { requireMembership, audit, notify, notifySchool, lockSchool } from './organizations.ts';
import { applicationLabels, interviewLabels } from '../messages/th.ts';
export async function authorizedApplication(user: User, applicationId: string) {
    const application = await getApplication(applicationId);
    assert(application, 'ไม่พบใบสมัคร', 404);
    if (user.role === 'TEACHER')
        assert(application.teacher_id === user.id, 'ไม่พบใบสมัคร', 404);
    else
        await requireMembership(user, application.school_id);
    return application;
}
async function history(user: User, application: ApplicationView, status: ApplicationStatus, message = '') { await query('UPDATE applications SET status=$1,updated_at=$2 WHERE id=$3', [status, now(), application.id]); await query('INSERT INTO application_history(id,application_id,actor_id,status,message,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), application.id, user.id, status, message, now()]); await audit(user.id, 'APPLICATION_' + status, application.id); }
/** Refuses a step that the school cannot take with this applicant now. Call it with the school locked. */
async function assertStep(application: ApplicationView, next: ApplicationStatus) {
    const job = await getJob(application.job_id);
    assert(job, 'ไม่พบงาน', 404);
    const hired = await countHired(job.id), problem = stepProblem(next, application, job, hired);
    assert(!problem, problem ?? '', 409);
    return { job, hired };
}
export async function applyToJob(user: User, input: unknown) {
    assert(user.role === 'TEACHER', 'เฉพาะบัญชีครูที่สมัครงานได้', 403);
    const data = applySchema.parse(input);
    try {
        return await transaction(async () => {
            const initial = await getJob(data.job_id);
            assert(initial, 'ไม่พบตำแหน่งงาน', 404);
            await lockSchool(initial.school_id);
            const job = await getJob(data.job_id);
            assert(job && isJobOpen(job, job.school_active, job.verification), 'ประกาศนี้ปิดรับหรือหมดเขตแล้ว', 409);
            assert(job.form_version_id === data.form_version_id, 'แบบฟอร์มมีการเปลี่ยนแปลง กรุณาเปิดหน้าสมัครใหม่', 409);
            const profile = await getProfile(user.id);
            const missing = applicationMissing(profile);
            assert(profile && !missing.length, `กรุณากรอก${missing.join(', ')}ในโปรไฟล์ให้ครบก่อนสมัคร`);
            assert(meetsDegree(profile.degree, job.min_degree), 'ตำแหน่งนี้ต้องการคุณวุฒิขั้นต่ำ ' + job.min_degree);
            assert(!job.requires_license || validLicense(profile), 'ตำแหน่งนี้ต้องมีใบอนุญาตประกอบวิชาชีพครูที่ยังไม่หมดอายุ');
            const fields = await getFields(job.form_version_id);
            const cleaned: Record<string, string> = {};
            for (const field of fields) {
                const answer = (data.answers[field.id] ?? '').trim();
                assert(!field.required || !!answer, `กรุณาตอบ: ${field.label}`);
                if (answer && field.type === 'yesno')
                    assert(['ใช่', 'ไม่ใช่'].includes(answer), 'คำตอบไม่ถูกต้อง');
                if (answer && field.type === 'select')
                    assert(field.options?.includes(answer), 'คำตอบไม่อยู่ในตัวเลือก');
                cleaned[field.id] = answer;
            }
            const problem = offerProblem(job, await countHired(job.id));
            assert(!problem, problem ?? '', 409);
            const applicationId = id();
            const snapshot = { name: user.name, email: user.email, profile, job: { title: job.title, subject_id: job.subject_id, description: job.description, requirements: job.requirements, salary_min: job.salary_min, salary_max: job.salary_max, min_years: job.min_years, min_degree: job.min_degree, requires_license: job.requires_license }, fields, consent_at: now() };
            await query("INSERT INTO applications(id,job_id,teacher_id,school_id,status,snapshot,answers,form_version_id,created_at,updated_at) VALUES($1,$2,$3,$4,'SUBMITTED',$5,$6,$7,$8,$8)", [applicationId, job.id, user.id, job.school_id, JSON.stringify(snapshot), JSON.stringify(cleaned), job.form_version_id, now()]);
            await query("INSERT INTO application_history(id,application_id,actor_id,status,message,created_at) VALUES($1,$2,$3,'SUBMITTED',$4,$5)", [id(), applicationId, user.id, 'โรงเรียนได้รับใบสมัครของคุณแล้ว', now()]);
            await notify(user.id, 'ส่งใบสมัครสำเร็จ', job.title, `/teacher/applications/${applicationId}`);
            await notifySchool(job.school_id, 'มีผู้สมัครใหม่', `${user.name} สมัคร ${job.title}`, `/school/applicants/${applicationId}`);
            await audit(user.id, 'APPLICATION_SUBMITTED', applicationId);
            return applicationId;
        });
    }
    catch (error) {
        if (isUniqueError(error))
            throw new AppError('คุณเคยสมัครงานนี้แล้ว ตรวจสอบได้ที่ใบสมัครของฉัน', 409);
        throw error;
    }
}
export async function setApplicationStatus(user: User, applicationId: string, status: ApplicationStatus) {
    await transaction(async () => {
        const initial = await authorizedApplication(user, applicationId);
        await lockSchool(initial.school_id);
        const application = await authorizedApplication(user, applicationId);
        assert(canTransition(application.status, status, user.role === 'TEACHER' ? 'TEACHER' : 'SCHOOL'), 'ไม่สามารถเปลี่ยนสถานะนี้ได้ กรุณารีเฟรชข้อมูล', 409);
        assert(!['INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED'].includes(status), 'กรุณาใช้เมนูนัดสัมภาษณ์');
        const { job, hired } = await assertStep(application, status);
        if (status === 'HIRED' && hired + 1 >= job.vacancies) {
            // A post the school has put in the archive stays there.
            await query("UPDATE job_posts SET status='CLOSED',updated_at=$1 WHERE id=$2 AND status<>'ARCHIVED'", [now(), job.id]);
            await audit(user.id, 'JOB_FILLED', job.id);
        }
        const accepted = user.role === 'TEACHER' && status === 'HIRED';
        await history(user, application, status, accepted ? 'คุณครูตอบรับข้อเสนอ' : '');
        if (status === 'WITHDRAWN' || status === 'REJECTED' || status === 'OFFER_DECLINED')
            await query("UPDATE interviews SET status='CANCELLED' WHERE application_id=$1 AND status IN ('SCHEDULED','ACCEPTED','RESCHEDULE_REQUESTED')", [applicationId]);
        if (user.role === 'TEACHER')
            await notifySchool(application.school_id, accepted ? 'คุณครูตอบรับข้อเสนอจ้างแล้ว' : applicationLabels[status], accepted ? `${application.teacher_name}: ${application.job_title}` : application.teacher_name, `/school/applicants/${applicationId}`);
        else
            await notify(application.teacher_id, 'สถานะใบสมัครเปลี่ยนแปลง', `${application.job_title}: ${applicationLabels[status]}`, `/teacher/applications/${applicationId}`);
    });
}
export async function addNote(user: User, applicationId: string, body: string) { assert(body.trim().length > 0 && body.length <= 5000, 'กรุณากรอกบันทึกไม่เกิน 5,000 ตัวอักษร'); const a = await authorizedApplication(user, applicationId); await requireMembership(user, a.school_id); await transaction(async () => { await query('INSERT INTO candidate_notes(id,application_id,author_id,body,created_at) VALUES($1,$2,$3,$4,$5)', [id(), applicationId, user.id, body.trim(), now()]); await audit(user.id, 'INTERNAL_NOTE_ADDED', applicationId); }); }
export async function scheduleInterview(user: User, input: unknown) {
    const data = interviewSchema.parse(input);
    return transaction(async () => {
        const initial = await authorizedApplication(user, data.application_id);
        await lockSchool(initial.school_id);
        const application = await authorizedApplication(user, data.application_id);
        await requireMembership(user, application.school_id);
        assert(['SHORTLISTED', 'INTERVIEW_SCHEDULED'].includes(application.status), 'ต้องคัดเลือกผู้สมัครก่อนนัดสัมภาษณ์', 409);
        await assertStep(application, 'INTERVIEW_SCHEDULED');
        // One the teacher turned down keeps saying so.
        await query("UPDATE interviews SET status='CANCELLED' WHERE application_id=$1 AND status IN ('SCHEDULED','ACCEPTED','RESCHEDULE_REQUESTED')", [application.id]);
        const interviewId = id();
        await query('INSERT INTO interviews(id,application_id,starts_at,mode,location,details,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)', [interviewId, application.id, data.starts_at, data.mode, data.location, data.details, now()]);
        await history(user, application, 'INTERVIEW_SCHEDULED', 'โรงเรียนส่งนัดสัมภาษณ์');
        await notify(application.teacher_id, 'คุณได้รับนัดสัมภาษณ์', application.job_title, `/teacher/applications/${application.id}`);
        return interviewId;
    });
}
export async function respondInterview(user: User, interviewId: string, status: string) {
    await transaction(async () => {
        const interview = (await query<Interview>('SELECT * FROM interviews WHERE id=$1', [interviewId]))[0];
        assert(interview, 'ไม่พบนัดสัมภาษณ์', 404);
        const initial = await authorizedApplication(user, interview.application_id);
        await lockSchool(initial.school_id);
        const application = await authorizedApplication(user, interview.application_id);
        const current = (await query<Interview>('SELECT * FROM interviews WHERE id=$1', [interviewId]))[0];
        assert(application.status === 'INTERVIEW_SCHEDULED', 'ใบสมัครนี้ไม่อยู่ในช่วงสัมภาษณ์', 409);
        if (user.role === 'TEACHER') {
            assert(['ACCEPTED', 'DECLINED', 'RESCHEDULE_REQUESTED'].includes(status), 'สถานะไม่ถูกต้อง');
            assert(interviewAnswers(current).includes(status), 'นัดนี้ตอบกลับไม่ได้แล้ว กรุณารีเฟรชเพื่อดูนัดล่าสุด', 409);
            assert(new Date(current.starts_at) > new Date(), 'นัดนี้ผ่านไปแล้ว', 409);
            await notifySchool(application.school_id, 'ผู้สมัครตอบกลับนัดสัมภาษณ์', `${application.teacher_name}: ${interviewLabels[status]}`, `/school/applicants/${application.id}`);
        }
        else {
            await requireMembership(user, application.school_id);
            assert(['COMPLETED', 'CANCELLED'].includes(status), 'สถานะไม่ถูกต้อง');
            assert(['SCHEDULED', 'ACCEPTED', 'RESCHEDULE_REQUESTED'].includes(current.status), 'ไม่สามารถเปลี่ยนนัดนี้ได้', 409);
            if (status === 'COMPLETED') {
                assert(current.status !== 'RESCHEDULE_REQUESTED', 'ผู้สมัครขอเลื่อนนัด กรุณานัดใหม่');
                assert(new Date(current.starts_at) <= new Date(), 'ยังไม่ถึงเวลาสัมภาษณ์');
                await assertStep(application, 'INTERVIEW_COMPLETED');
                await history(user, application, 'INTERVIEW_COMPLETED', 'สัมภาษณ์เสร็จสิ้น');
            }
            await notify(application.teacher_id, 'อัปเดตนัดสัมภาษณ์', application.job_title, `/teacher/applications/${application.id}`);
        }
        await query('UPDATE interviews SET status=$1 WHERE id=$2', [status, interviewId]);
        await audit(user.id, 'INTERVIEW_' + status, interviewId);
    });
}
/** Every teacher this school can find: the best match for `job` first, and otherwise whoever looked after their profile last. */
export async function discoverCandidates(user: User, job?: JobView) {
    assert(user.role === 'SCHOOL', 'สำหรับโรงเรียนเท่านั้น', 403);
    const membership = await getSchoolMembership(user.id);
    assert(membership, 'กรุณาสร้างโรงเรียนก่อน');
    await requireMembership(user, membership.school_id);
    const school = await getSchool(membership.school_id);
    assert(school?.verification === 'VERIFIED', 'ยืนยันโรงเรียนก่อนค้นหาครู');
    const found = await query<Scored & Pick<Profile, 'user_id' | 'headline'> & {
        name: string;
        subject_name: string;
    }>("SELECT p.user_id,p.headline,p.subject_id,p.years,p.province,p.level,p.degree,p.license,p.license_expires,p.preferred_provinces,p.expected_salary,p.skills,u.name,s.name AS subject_name FROM teacher_profiles p JOIN users u ON u.id=p.user_id LEFT JOIN subjects s ON s.id=p.subject_id WHERE p.discoverable=1 AND p.open_to_work=1 AND u.active=1 ORDER BY p.updated_at DESC,p.user_id");
    // The rest of what the score needs, such as the expected salary, is not the school's to read.
    return found.map(teacher => ({
        user_id: teacher.user_id, name: teacher.name, headline: teacher.headline, subject_id: teacher.subject_id, subject_name: teacher.subject_name,
        years: teacher.years, province: teacher.province, level: teacher.level, score: job ? matchJob(teacher, job)!.score : null,
    })).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}
/** Asks a teacher the school can find to apply for one of its open jobs. A teacher hears of a job only once, and a school asks so many times a day. */
export async function inviteToApply(user: User, jobId: string, teacherId: string) {
    assert(user.role === 'SCHOOL', 'สำหรับโรงเรียนเท่านั้น', 403);
    await transaction(async () => {
        const initial = await getJob(jobId);
        assert(initial, 'ไม่พบงาน', 404);
        await lockSchool(initial.school_id);
        await requireMembership(user, initial.school_id);
        const job = (await getJob(jobId))!;
        assert(isJobOpen(job, job.school_active, job.verification), 'ชวนได้เฉพาะตำแหน่งที่เปิดรับสมัครอยู่', 409);
        const [applied] = await query('SELECT id FROM applications WHERE job_id=$1 AND teacher_id=$2', [jobId, teacherId]);
        assert(!applied, 'คุณครูท่านนี้สมัครงานนี้แล้ว', 409);
        const [found] = await query("SELECT p.user_id FROM teacher_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=$1 AND p.discoverable=1 AND p.open_to_work=1 AND u.active=1", [teacherId]);
        assert(found, 'ไม่พบคุณครูที่เปิดให้ค้นพบโปรไฟล์', 404);
        assert(!(await invitedTeachers(jobId)).includes(teacherId), 'ชวนคุณครูท่านนี้แล้ว', 409);
        // Counted with the school locked, so two members cannot both send the last one.
        assert(await invitationsToday(job.school_id) < INVITES_PER_DAY, `วันนี้โรงเรียนส่งคำชวนครบ ${INVITES_PER_DAY} ครั้งแล้ว ส่งต่อได้พรุ่งนี้`, 429);
        await notify(teacherId, INVITATION, `${job.school_name}: ${job.title}`, `/jobs/${jobId}`);
        await audit(user.id, 'TEACHER_INVITED', jobId, teacherId);
    });
}
export async function snapshotProfile(application: ApplicationView) {
    return json<{
        profile: Profile;
    }>(application.snapshot, { profile: {} as Profile }).profile;
}
