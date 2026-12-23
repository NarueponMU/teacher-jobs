import { query } from '../lib/db.ts';
import type { User, Profile, School, Subject, JobView, ApplicationView, Membership, FormField, Interview, Notification, Timeline, Document } from '../lib/types.ts';
import { json } from '../lib/types.ts';
import { searchTerms } from '../lib/search-terms.ts';
export const getUser = async (id: string) => (await query<User>('SELECT id,name,email,role,active,created_at FROM users WHERE id=$1', [id]))[0] ?? null;
export const getProfile = async (id: string) => (await query<Profile>('SELECT * FROM teacher_profiles WHERE user_id=$1', [id]))[0] ?? null;
export const getSubjects = () => query<Subject>('SELECT * FROM subjects ORDER BY category,name');
export const getSchool = async (id: string) => (await query<School>('SELECT * FROM schools WHERE id=$1', [id]))[0] ?? null;
export const getSchoolMembership = async (userId: string, schoolId?: string) => (await query<Membership>('SELECT * FROM school_members WHERE user_id=$1' + (schoolId ? ' AND school_id=$2' : '') + ' ORDER BY school_id LIMIT 1', schoolId ? [userId, schoolId] : [userId]))[0] ?? null;
export const listSchools = (publicOnly = true) => query<School>(`SELECT * FROM schools ${publicOnly ? "WHERE active=1 AND verification='VERIFIED'" : ''} ORDER BY created_at DESC`);
/** What the search text is looked up in. */
const searchedColumns = ['j.title', 's.name', 'sub.name', 'j.level', 's.province', 's.district'];
const jobJoin = 'SELECT j.*,s.name AS school_name,s.province,s.district,s.school_type,s.verification,s.active AS school_active,s.initials,s.color,sub.name AS subject_name FROM job_posts j JOIN schools s ON s.id=j.school_id JOIN subjects sub ON sub.id=j.subject_id';
export interface JobFilters {
    q?: string;
    province?: string;
    subject?: string;
    type?: string;
    schoolType?: string;
    level?: string;
    salary?: string;
    experience?: string;
    license?: string;
    schoolId?: string;
    savedBy?: string;
    sort?: string;
}
export async function listJobs(f: JobFilters = {}) {
    const values: unknown[] = [];
    const where = ["j.status='PUBLISHED'", "s.active=1", "s.verification='VERIFIED'"];
    const param = (value: unknown) => { values.push(value); return '$' + values.length; };
    where.push(`j.closes_at>${param(new Date().toISOString())}`, `j.opens_at<=${param(new Date().toISOString())}`);
    for (const names of searchTerms(f.q ?? '')) {
        const patterns = names.map(name => param(`%${name.replace(/[%_!]/g, '!$&')}%`));
        where.push(`(${searchedColumns.flatMap(column => patterns.map(p => `LOWER(${column}) LIKE ${p} ESCAPE '!'`)).join(' OR ')})`);
    }
    for (const [value, column] of [[f.province, 's.province'], [f.subject, 'j.subject_id'], [f.type, 'j.job_type'], [f.schoolType, 's.school_type'], [f.level, 'j.level'], [f.schoolId, 'j.school_id']] as const)
        if (value)
            where.push(`${column}=${param(value)}`);
    if (f.salary && Number.isFinite(Number(f.salary)))
        where.push(`j.salary_max>=${param(Number(f.salary))}`);
    if (f.experience === 'new')
        where.push('j.min_years=0');
    if (f.license === 'no')
        where.push('j.requires_license=0');
    if (f.savedBy)
        where.push(`EXISTS(SELECT 1 FROM saved_jobs sj WHERE sj.job_id=j.id AND sj.user_id=${param(f.savedBy)})`);
    // PostgreSQL would put the jobs without a stated salary first.
    const sort = f.sort === 'salary' ? 'j.salary_max DESC NULLS LAST' : f.sort === 'closing' ? 'j.closes_at ASC' : 'j.published_at DESC';
    return query<JobView>(`${jobJoin} WHERE ${where.join(' AND ')} ORDER BY ${sort},j.id LIMIT 500`, values);
}
export const getJob = async (id: string) => (await query<JobView>(`${jobJoin} WHERE j.id=$1`, [id]))[0] ?? null;
export const schoolJobs = (schoolId: string) => query<JobView>(`${jobJoin} WHERE j.school_id=$1 ORDER BY j.created_at DESC`, [schoolId]);
export async function getFields(versionId: string | null) {
    if (!versionId)
        return [];
    const row = (await query<{
        fields: string;
    }>('SELECT fields FROM form_versions WHERE id=$1', [versionId]))[0];
    return json<FormField[]>(row?.fields, []);
}
export const getSavedIds = async (userId: string) => (await query<{
    job_id: string;
}>('SELECT job_id FROM saved_jobs WHERE user_id=$1', [userId])).map(s => s.job_id);
const applicationJoin = 'SELECT a.*,j.title AS job_title,j.subject_id,s.name AS school_name,s.province,u.name AS teacher_name,u.email AS teacher_email FROM applications a JOIN job_posts j ON j.id=a.job_id JOIN schools s ON s.id=a.school_id JOIN users u ON u.id=a.teacher_id';
export const teacherApplications = (userId: string) => query<ApplicationView>(`${applicationJoin} WHERE a.teacher_id=$1 ORDER BY a.created_at DESC`, [userId]);
export const schoolApplications = (schoolId: string) => query<ApplicationView>(`${applicationJoin} WHERE a.school_id=$1 ORDER BY a.created_at DESC`, [schoolId]);
export const getApplication = async (id: string) => (await query<ApplicationView>(`${applicationJoin} WHERE a.id=$1`, [id]))[0] ?? null;
export const applicationTimeline = (id: string) => query<Timeline>('SELECT * FROM application_history WHERE application_id=$1 ORDER BY created_at DESC,id', [id]);
export const applicationInterviews = (id: string) => query<Interview>('SELECT * FROM interviews WHERE application_id=$1 ORDER BY starts_at DESC', [id]);
export const applicationNotes = (id: string) => query<{
    id: string;
    body: string;
    name: string;
    created_at: string;
}>('SELECT n.*,u.name FROM candidate_notes n JOIN users u ON u.id=n.author_id WHERE application_id=$1 ORDER BY created_at DESC', [id]);
export const getNotifications = (userId: string) => query<Notification>('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100', [userId]);
export const getDocument = async (id: string) => (await query<Document>('SELECT * FROM documents WHERE id=$1', [id]))[0] ?? null;
export async function counts() {
    const tables = ['users', 'schools', 'job_posts', 'applications'] as const;
    const result: Record<string, number> = {};
    for (const table of tables)
        result[table] = Number((await query<{
            count: number;
        }>(`SELECT COUNT(*) AS count FROM ${table}`))[0].count);
    return result;
}
