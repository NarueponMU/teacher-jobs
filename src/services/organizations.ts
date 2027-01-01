import { query, transaction, id, now } from '../lib/db.ts';
import { assert, AppError } from '../lib/errors.ts';
import { getApplication, getSchool, getSchoolMembership, getJob, getDocument } from '../repositories/index.ts';
import { schoolSchema, profileSchema, jobSchema } from '../schemas/index.ts';
import type { User, Membership } from '../lib/types.ts';
import { asksForPapers, identityChanges, isHeld, isSchoolProfileComplete, jobMoves, MIN_REASON } from './rules.ts';
/** `userId` is null for what was done outside the site, such as a command. */
export async function audit(userId: string | null, action: string, entityId: string, detail = '') { await query('INSERT INTO audit_logs(id,actor_id,action,entity_id,detail,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), userId, action, entityId, detail, now()]); }
export async function notify(userId: string, title: string, body: string, href: string) { await query('INSERT INTO notifications(id,user_id,title,body,href,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), userId, title, body, href, now()]); }
export async function notifySchool(schoolId: string, title: string, body: string, href: string) {
    for (const member of await query<Membership>('SELECT * FROM school_members WHERE school_id=$1', [schoolId]))
        await notify(member.user_id, title, body, href);
}
async function notifyAdmins(title: string, body: string, href: string) {
    for (const admin of await query<Pick<User, 'id'>>("SELECT id FROM users WHERE role='ADMIN' AND active=1"))
        await notify(admin.id, title, body, href);
}
export async function requireMembership(user: User, schoolId: string, manage = false) { assert(user.role === 'SCHOOL', 'สำหรับบัญชีโรงเรียนเท่านั้น', 403); const membership = await getSchoolMembership(user.id, schoolId); assert(membership, 'ไม่พบข้อมูลหรือไม่มีสิทธิ์เข้าถึง', 404); assert(!manage || membership.role !== 'RECRUITER', 'ผู้ดูแลโรงเรียนเท่านั้นที่จัดการส่วนนี้ได้', 403); const school = await getSchool(schoolId); assert(school?.active, 'โรงเรียนถูกระงับการใช้งาน', 403); return membership; }
export async function lockSchool(schoolId: string) { await query(`SELECT id FROM schools WHERE id=$1${process.env.DATABASE_DRIVER === 'sqlite' ? '' : ' FOR UPDATE'}`, [schoolId]); }
export async function saveProfile(user: User, input: unknown) {
    assert(user.role === 'TEACHER', 'สำหรับครูเท่านั้น', 403);
    const data = profileSchema.parse(input);
    if (data.resume_id) {
        const document = await getDocument(data.resume_id);
        assert(document?.owner_id === user.id, 'ไม่พบเอกสารของคุณ');
    }
    const columns = Object.keys(data);
    const values = Object.values(data).map(v => Array.isArray(v) ? JSON.stringify(v) : typeof v === 'boolean' ? Number(v) : v);
    values[columns.indexOf('license_expires')] = data.license_expires || null;
    await transaction(async () => { await query(`UPDATE teacher_profiles SET ${columns.map((c, i) => `${c}=$${i + 1}`).join(',')},updated_at=$${values.length + 1} WHERE user_id=$${values.length + 2}`, [...values, now(), user.id]); await audit(user.id, 'PROFILE_UPDATED', user.id); });
}
/** Inserts a school owned by `ownerId`; call inside a transaction. Missing profile fields start empty. */
export async function createSchool(ownerId: string, data: { name: string; province: string; school_type: string; district?: string; about?: string; benefits?: string; website?: string }) {
    const newId = id();
    await query('INSERT INTO schools(id,name,slug,province,district,school_type,about,benefits,website,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)', [newId, data.name, newId, data.province, data.district ?? '', data.school_type, data.about ?? '', data.benefits ?? '', data.website ?? '', now()]);
    await query("INSERT INTO school_members(school_id,user_id,role) VALUES($1,$2,'OWNER')", [newId, ownerId]);
    await audit(ownerId, 'SCHOOL_CREATED', newId);
    return newId;
}
export async function saveSchool(user: User, input: unknown, schoolId?: string) {
    assert(user.role === 'SCHOOL', 'สำหรับโรงเรียนเท่านั้น', 403);
    const data = schoolSchema.parse(input);
    return transaction(async () => {
        if (schoolId) {
            await lockSchool(schoolId);
            await requireMembership(user, schoolId, true);
            const old = await getSchool(schoolId);
            // The papers that were approved, or are being checked, are for the old school.
            const unproven = old && !asksForPapers(old) && identityChanges(old, data).length > 0;
            const columns = Object.keys(data);
            await query(`UPDATE schools SET ${columns.map((c, i) => `${c}=$${i + 1}`).join(',')},updated_at=$8 WHERE id=$9`, [...Object.values(data), now(), schoolId]);
            if (unproven) {
                await query("UPDATE school_verifications SET decision='OUTDATED' WHERE school_id=$1 AND decision='PENDING'", [schoolId]);
                await query("UPDATE schools SET verification='NEEDS_INFO',verification_note=$1 WHERE id=$2", ['ข้อมูลสำคัญของโรงเรียนเปลี่ยนแปลง กรุณาส่งหลักฐานตรวจสอบอีกครั้ง', schoolId]);
            }
            await audit(user.id, 'SCHOOL_UPDATED', schoolId);
            return schoolId;
        }
        assert(!await getSchoolMembership(user.id), 'บัญชีนี้มีโรงเรียนแล้ว');
        return createSchool(user.id, data);
    });
}
export async function submitVerification(user: User, schoolId: string, evidenceId: string, note: string) {
    await transaction(async () => {
        await lockSchool(schoolId);
        await requireMembership(user, schoolId, true);
        const school = await getSchool(schoolId);
        assert(school && ['DRAFT', 'NEEDS_INFO'].includes(school.verification), 'โรงเรียนนี้ส่งตรวจสอบแล้ว');
        assert(isSchoolProfileComplete(school), 'กรุณาเติมอำเภอและข้อมูลแนะนำโรงเรียนในโปรไฟล์ก่อนส่งตรวจสอบ');
        const evidence = await getDocument(evidenceId);
        assert(evidence?.owner_id === user.id, 'กรุณาแนบเอกสารหลักฐานของโรงเรียน');
        await query('INSERT INTO school_verifications(id,school_id,submitted_by,evidence_id,note,created_at) VALUES($1,$2,$3,$4,$5,$6)', [id(), schoolId, user.id, evidenceId, note.slice(0, 5000), now()]);
        await query("UPDATE schools SET verification='PENDING',updated_at=$1 WHERE id=$2", [now(), schoolId]);
        await notifyAdmins('มีโรงเรียนรอตรวจสอบ', school.name, '/admin/schools');
        await audit(user.id, 'VERIFICATION_SUBMITTED', schoolId);
    });
}
export async function saveJob(user: User, input: unknown, jobId?: string) {
    const data = jobSchema.parse(input);
    return transaction(async () => {
        await lockSchool(data.school_id);
        await requireMembership(user, data.school_id, true);
        const old = jobId ? await getJob(jobId) : null;
        if (jobId) {
            assert(old?.school_id === data.school_id, 'ไม่พบงาน', 404);
            assert(old.status === 'DRAFT', 'แก้ไขคุณสมบัติได้เฉพาะฉบับร่าง สร้างประกาศใหม่หากมีการเปลี่ยนเงื่อนไข', 409);
        }
        const jobIdValue = jobId ?? id();
        const { fields, ...jobData } = data;
        const values = { ...jobData, requires_license: Number(jobData.requires_license), skills: JSON.stringify(jobData.skills) };
        const columns = Object.keys(values);
        if (jobId)
            await query(`UPDATE job_posts SET ${columns.map((c, i) => `${c}=$${i + 1}`).join(',')},updated_at=$${columns.length + 1} WHERE id=$${columns.length + 2}`, [...Object.values(values), now(), jobId]);
        else
            await query(`INSERT INTO job_posts(id,${columns.join(',')},created_at,updated_at) VALUES(${Array.from({ length: columns.length + 3 }, (_, i) => '$' + (i + 1)).join(',')})`, [jobIdValue, ...Object.values(values), now(), now()]);
        const latest = (await query<{
            version: number;
        }>('SELECT MAX(version) AS version FROM form_versions WHERE job_id=$1', [jobIdValue]))[0];
        const versionId = id();
        await query('INSERT INTO form_versions(id,job_id,version,fields,created_at) VALUES($1,$2,$3,$4,$5)', [versionId, jobIdValue, Number(latest?.version ?? 0) + 1, JSON.stringify(fields), now()]);
        await query('UPDATE job_posts SET form_version_id=$1 WHERE id=$2', [versionId, jobIdValue]);
        await audit(user.id, 'JOB_SAVED', jobIdValue);
        return jobIdValue;
    });
}
export async function setJobStatus(user: User, jobId: string, status: string) {
    await transaction(async () => {
        const initial = await getJob(jobId);
        assert(initial, 'ไม่พบงาน', 404);
        await lockSchool(initial.school_id);
        await requireMembership(user, initial.school_id, true);
        const job = await getJob(jobId);
        assert(job, 'ไม่พบงาน', 404);
        assert(status !== 'PUBLISHED' || !isHeld(job), 'ทีมงานพักประกาศนี้ไว้ เผยแพร่ได้อีกครั้งเมื่อทีมงานตรวจแล้ว', 409);
        assert(jobMoves(job).includes(status), 'ไม่สามารถเปลี่ยนสถานะนี้ได้', 409);
        if (status === 'PUBLISHED') {
            assert(job.verification === 'VERIFIED', 'โรงเรียนต้องผ่านการยืนยันก่อนเผยแพร่งาน');
            assert(new Date(job.closes_at) > new Date(), 'ประกาศหมดเขตแล้ว');
        }
        await query("UPDATE job_posts SET status=$1,published_at=CASE WHEN $1='PUBLISHED' THEN COALESCE(published_at,$2) ELSE published_at END,updated_at=$2 WHERE id=$3", [status, now(), jobId]);
        await audit(user.id, 'JOB_' + status, jobId);
    });
}
/** The school's answer to an administrator who took its post off the site. One waits at a time. */
export async function askForReview(user: User, jobId: string, note: string) {
    const answer = note.trim().slice(0, 5000);
    await transaction(async () => {
        const initial = await getJob(jobId);
        assert(initial, 'ไม่พบงาน', 404);
        await lockSchool(initial.school_id);
        await requireMembership(user, initial.school_id, true);
        const job = (await getJob(jobId))!;
        assert(isHeld(job), 'ประกาศนี้ไม่ได้ถูกทีมงานพักไว้', 409);
        assert(!job.hold_appeal, 'ส่งคำขอไว้แล้ว รอทีมงานตอบกลับ', 409);
        assert(answer.length >= MIN_REASON, 'กรุณาบอกทีมงานว่าทำไมประกาศนี้ควรเผยแพร่ได้');
        await query('UPDATE job_posts SET hold_appeal=$1,updated_at=$2 WHERE id=$3', [answer, now(), jobId]);
        await notifyAdmins('โรงเรียนขอให้ตรวจประกาศอีกครั้ง', `${job.school_name}: ${job.title}`, '/admin/jobs');
        await audit(user.id, 'JOB_REVIEW_ASKED', jobId, answer);
    });
}
/** Suspending needs a reason. Neither it nor restoring is done, or logged, when nothing would change. */
function assertSuspension(active: number, suspend: boolean, reason: string) {
    assert(suspend === !!active, suspend ? 'ถูกระงับอยู่แล้ว' : 'ใช้งานได้ตามปกติอยู่แล้ว', 409);
    assert(!suspend || reason.length >= MIN_REASON, 'กรุณาบอกเหตุผลที่ระงับ');
}
export async function adminAction(user: User, input: {
    action: string;
    id: string;
    note?: string;
    /** The papers the administrator had in view. */
    submission?: string;
}) {
    assert(user.role === 'ADMIN', 'สำหรับแอดมินเท่านั้น', 403);
    const { action, id: entityId, submission } = input, note = (input.note ?? '').trim().slice(0, 5000);
    await transaction(async () => {
        if (['verify', 'needs-info', 'suspend-school', 'restore-school'].includes(action)) {
            await lockSchool(entityId);
            const school = await getSchool(entityId);
            assert(school, 'ไม่พบโรงเรียน', 404);
            if (action === 'verify' || action === 'needs-info') {
                assert(school.verification === 'PENDING', 'โรงเรียนนี้ไม่ได้อยู่ระหว่างตรวจสอบ', 409);
                const [waiting] = await query<{ id: string }>("SELECT id FROM school_verifications WHERE school_id=$1 AND decision='PENDING' ORDER BY created_at DESC LIMIT 1", [entityId]);
                assert(!submission || waiting?.id === submission, 'โรงเรียนส่งเอกสารชุดใหม่แล้ว โหลดหน้านี้อีกครั้งเพื่อตรวจชุดล่าสุด', 409);
                assert(action === 'verify' || note.length >= MIN_REASON, 'กรุณาระบุข้อมูลที่ต้องการเพิ่มเติม');
                const verification = action === 'verify' ? 'VERIFIED' : 'NEEDS_INFO';
                await query('UPDATE schools SET verification=$1,verification_note=$2,updated_at=$3 WHERE id=$4', [verification, note, now(), entityId]);
                await query("UPDATE school_verifications SET decision=$1,reviewed_by=$2,reviewed_at=$3 WHERE school_id=$4 AND decision='PENDING'", [verification, user.id, now(), entityId]);
                await notifySchool(entityId, action === 'verify' ? 'โรงเรียนผ่านการยืนยันแล้ว' : 'กรุณาส่งข้อมูลเพิ่มเติม', note || 'คุณสามารถเผยแพร่ประกาศงานได้แล้ว', '/school/verification');
            }
            else {
                const suspend = action === 'suspend-school';
                assertSuspension(school.active, suspend, note);
                await query('UPDATE schools SET active=$1,suspended_for=$2,updated_at=$3 WHERE id=$4', [suspend ? 0 : 1, suspend ? note : '', now(), entityId]);
                await notifySchool(entityId, suspend ? 'โรงเรียนถูกระงับการใช้งาน' : 'โรงเรียนใช้งานได้อีกครั้งแล้ว', suspend ? note : school.name, '/school');
            }
        }
        else if (action === 'suspend-user' || action === 'restore-user') {
            assert(entityId !== user.id, 'ไม่สามารถระงับบัญชีตัวเองได้');
            const target = (await query<User>('SELECT * FROM users WHERE id=$1', [entityId]))[0];
            assert(target && target.role !== 'ADMIN', 'ไม่สามารถแก้ไขบัญชีนี้ได้');
            const suspend = action === 'suspend-user';
            assertSuspension(target.active, suspend, note);
            await query('UPDATE users SET active=$1,suspended_for=$2,updated_at=$3 WHERE id=$4', [suspend ? 0 : 1, suspend ? note : '', now(), entityId]);
            if (suspend)
                await query('DELETE FROM sessions WHERE user_id=$1', [entityId]);
        }
        else if (action === 'pause-job' || action === 'release-job') {
            const initial = await getJob(entityId);
            assert(initial, 'ไม่พบประกาศ', 404);
            await lockSchool(initial.school_id);
            const job = (await getJob(entityId))!;
            if (action === 'pause-job') {
                // Also one that its school paused, which could otherwise open it again. Holding a held one gives a new reason.
                assert(['PUBLISHED', 'PAUSED'].includes(job.status), 'ประกาศนี้ไม่ได้เปิดรับหรือพักอยู่แล้ว', 409);
                assert(note.length >= MIN_REASON, 'กรุณาบอกเหตุผลให้โรงเรียนทราบ');
                await query("UPDATE job_posts SET status='PAUSED',admin_hold=$1,hold_appeal='',updated_at=$2 WHERE id=$3", [note, now(), entityId]);
                await notifySchool(job.school_id, 'ทีมงานพักประกาศของคุณ', `${job.title}: ${note}`, '/school/jobs');
            }
            else {
                assert(isHeld(job), 'ประกาศนี้ไม่ได้ถูกทีมงานพักไว้', 409);
                await query("UPDATE job_posts SET admin_hold='',hold_appeal='',updated_at=$1 WHERE id=$2", [now(), entityId]);
                await notifySchool(job.school_id, 'เผยแพร่ประกาศได้อีกครั้งแล้ว', job.title, '/school/jobs');
            }
        }
        else if (action === 'undo-hire') {
            const initial = await getApplication(entityId);
            assert(initial, 'ไม่พบใบสมัคร', 404);
            await lockSchool(initial.school_id);
            const application = (await getApplication(entityId))!;
            assert(application.status === 'HIRED', 'ใบสมัครนี้ไม่ได้บันทึกว่าจ้างแล้ว โหลดหน้านี้อีกครั้งเพื่อดูสถานะล่าสุด', 409);
            assert(note.length >= MIN_REASON, 'กรุณาบอกเหตุผลให้คุณครูและโรงเรียนทราบ');
            // Back to the offer that every hire comes from, which frees the place. A post that closed once it was full stays closed.
            const title = 'ทีมงานแก้การจ้างที่บันทึกผิด', body = `${application.job_title}: ${note}`;
            await query("UPDATE applications SET status='OFFERED',updated_at=$1 WHERE id=$2", [now(), entityId]);
            await query("INSERT INTO application_history(id,application_id,actor_id,status,message,created_at) VALUES($1,$2,$3,'OFFERED',$4,$5)", [id(), entityId, user.id, `${title}: ${note}`, now()]);
            await notify(application.teacher_id, title, body, `/teacher/applications/${entityId}`);
            await notifySchool(application.school_id, title, `${application.teacher_name}, ${body}`, `/school/applicants/${entityId}`);
        }
        else
            throw new AppError('ไม่รู้จักคำสั่งนี้');
        await audit(user.id, 'ADMIN_' + action.toUpperCase(), entityId, note);
    });
}
