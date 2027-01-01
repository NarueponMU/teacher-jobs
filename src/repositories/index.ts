import { query } from '../lib/db.ts';
import type { User, Profile, School, Subject, JobView, ApplicationView, Membership, FormField, Interview, Notification, Timeline, Document, Hire } from '../lib/types.ts';
import { json } from '../lib/types.ts';
import type { Opening } from '../lib/schools.ts';
import { searchTerms } from '../lib/search-terms.ts';
import { listOf } from '../lib/job-search.ts';
import { bangkokMidnight } from '../lib/format.ts';
export const getUser = async (id: string) => (await query<User>('SELECT id,name,email,role,active,created_at FROM users WHERE id=$1', [id]))[0] ?? null;
export const getProfile = async (id: string) => (await query<Profile>('SELECT * FROM teacher_profiles WHERE user_id=$1', [id]))[0] ?? null;
export const getSubjects = () => query<Subject>('SELECT * FROM subjects ORDER BY category,name');
export const getSchool = async (id: string) => (await query<School>('SELECT * FROM schools WHERE id=$1', [id]))[0] ?? null;
export const getSchoolMembership = async (userId: string, schoolId?: string) => (await query<Membership>('SELECT * FROM school_members WHERE user_id=$1' + (schoolId ? ' AND school_id=$2' : '') + ' ORDER BY school_id LIMIT 1', schoolId ? [userId, schoolId] : [userId]))[0] ?? null;
export const listSchools = (publicOnly = true) => query<School>(`SELECT * FROM schools ${publicOnly ? "WHERE active=1 AND verification='VERIFIED'" : ''} ORDER BY created_at DESC`);
/** What the search text is looked up in. */
const searchedColumns = ['j.title', 's.name', 'sub.name', 'j.level', 's.province', 's.district'];
const jobTables = 'job_posts j JOIN schools s ON s.id=j.school_id JOIN subjects sub ON sub.id=j.subject_id';
const jobJoin = `SELECT j.*,s.name AS school_name,s.province,s.district,s.school_type,s.verification,s.active AS school_active,s.initials,s.color,sub.name AS subject_name FROM ${jobTables}`;
export interface JobFilters {
    q?: string;
    province?: string;
    /** The subject, type, school type and level may each hold several values, separated by commas; any of them will do. */
    subject?: string;
    type?: string;
    schoolType?: string;
    level?: string;
    /** The pay must start here or higher. */
    salary?: string;
    /** With a salary: also keep the jobs that may pay it, because their range reaches it or they state none. */
    mayPay?: string;
    experience?: string;
    license?: string;
    schoolId?: string;
    savedBy?: string;
    sort?: string;
}
type Param = (value: unknown) => string;
/** `$1`, `$2`… for the values of one query, collected in `values`. */
function parameters() {
    const values: unknown[] = [];
    const param: Param = value => '$' + values.push(value);
    return { values, param };
}
/** Published, still open, and from a verified school. */
function openConditions(param: Param) {
    const now = new Date().toISOString();
    return ["j.status='PUBLISHED'", 's.active=1', "s.verification='VERIFIED'", `j.closes_at>${param(now)}`, `j.opens_at<=${param(now)}`];
}
function filterConditions(f: JobFilters, param: Param) {
    const where: string[] = [];
    for (const names of searchTerms(f.q ?? '')) {
        const patterns = names.map(name => param(`%${name.replace(/[%_!]/g, '!$&')}%`));
        where.push(`(${searchedColumns.flatMap(column => patterns.map(p => `LOWER(${column}) LIKE ${p} ESCAPE '!'`)).join(' OR ')})`);
    }
    for (const [value, column] of [[f.province, 's.province'], [f.schoolId, 'j.school_id']] as const)
        if (value)
            where.push(`${column}=${param(value)}`);
    for (const [value, column] of [[f.subject, 'j.subject_id'], [f.type, 'j.job_type'], [f.schoolType, 's.school_type'], [f.level, 'j.level']] as const) {
        const values = listOf(value);
        if (values.length)
            where.push(`${column} IN (${values.map(param).join(',')})`);
    }
    if (f.salary && Number.isFinite(Number(f.salary)))
        where.push(f.mayPay ? `(j.salary_max>=${param(Number(f.salary))} OR j.salary_max IS NULL)` : `j.salary_min>=${param(Number(f.salary))}`);
    if (f.experience === 'new')
        where.push('j.min_years=0');
    if (f.license === 'no')
        where.push('j.requires_license=0');
    if (f.savedBy)
        where.push(`EXISTS(SELECT 1 FROM saved_jobs sj WHERE sj.job_id=j.id AND sj.user_id=${param(f.savedBy)})`);
    return where;
}
export async function listJobs(f: JobFilters = {}) {
    const { values, param } = parameters();
    const where = [...openConditions(param), ...filterConditions(f, param)];
    // PostgreSQL would put the jobs without a stated salary first.
    const sort = f.sort === 'salary' ? 'j.salary_max DESC NULLS LAST' : f.sort === 'closing' ? 'j.closes_at ASC' : 'j.published_at DESC';
    return query<JobView>(`${jobJoin} WHERE ${where.join(' AND ')} ORDER BY ${sort},j.id LIMIT 500`, values);
}
/** How many jobs each of these searches finds, asked in one query. */
export async function countJobs(searches: readonly JobFilters[]) {
    if (!searches.length)
        return [];
    const { values, param } = parameters();
    const counts = searches.map((f, index) => `COUNT(CASE WHEN ${['1=1', ...filterConditions(f, param)].join(' AND ')} THEN 1 END) AS n${index}`);
    const [row] = await query<Record<string, number | string>>(`SELECT ${counts.join(',')} FROM ${jobTables} WHERE ${openConditions(param).join(' AND ')}`, values);
    return searches.map((_, index) => Number(row[`n${index}`]));
}
/** The subjects with openings, the most openings first. */
export async function openSubjects(limit = 100) {
    const { values, param } = parameters();
    const rows = await query<{ id: string; name: string }>(`SELECT sub.id,sub.name,COUNT(*) AS openings FROM ${jobTables} WHERE ${openConditions(param).join(' AND ')} GROUP BY sub.id,sub.name ORDER BY openings DESC,sub.name LIMIT ${param(limit)}`, values);
    return rows.map(({ id, name }) => ({ id, name }));
}
/** Every open position, as much of it as a school's card shows. */
export function listOpenings() {
    const { values, param } = parameters();
    return query<Opening>(`SELECT j.id,j.school_id,j.subject_id,sub.name AS subject_name,j.level,j.salary_min,j.closes_at FROM ${jobTables} WHERE ${openConditions(param).join(' AND ')} ORDER BY j.closes_at,j.id`, values);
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
const applicationJoin = 'SELECT a.*,j.title AS job_title,j.subject_id,s.name AS school_name,s.province,u.name AS teacher_name,u.email AS teacher_email,u.active AS teacher_active FROM applications a JOIN job_posts j ON j.id=a.job_id JOIN schools s ON s.id=a.school_id JOIN users u ON u.id=a.teacher_id';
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
export const countHired = async (jobId: string) => Number((await query<{ count: number }>("SELECT COUNT(*) AS count FROM applications WHERE job_id=$1 AND status='HIRED'", [jobId]))[0].count);
/** The title of the notification that is an invitation: a teacher has been invited to a job when they have one that leads to it. */
export const INVITATION = 'โรงเรียนชวนคุณสมัครงาน';
export const invitedTeachers = async (jobId: string) => (await query<Pick<Notification, 'user_id'>>('SELECT user_id FROM notifications WHERE title=$1 AND href=$2', [INVITATION, `/jobs/${jobId}`])).map(n => n.user_id);
/** How many invitations a school has sent today, by the calendar in Thailand, for all its posts. */
export const invitationsToday = async (schoolId: string) => Number((await query<{ count: number }>("SELECT COUNT(*) AS count FROM notifications n JOIN job_posts j ON n.href='/jobs/'||j.id WHERE n.title=$1 AND j.school_id=$2 AND n.created_at>=$3", [INVITATION, schoolId, bangkokMidnight()]))[0].count);
/** Everyone recorded as hired, the latest first, for an administrator to put a mistake right: who, where and when, and none of the application itself. */
export const listHires = () => query<Hire>(`SELECT a.id,u.name AS teacher_name,j.title AS job_title,s.name AS school_name,a.updated_at AS hired_at,
    CASE WHEN a.teacher_id=(SELECT h.actor_id FROM application_history h WHERE h.application_id=a.id AND h.status='HIRED' ORDER BY h.created_at DESC LIMIT 1) THEN 1 ELSE 0 END AS accepted
    FROM applications a JOIN users u ON u.id=a.teacher_id JOIN job_posts j ON j.id=a.job_id JOIN schools s ON s.id=a.school_id WHERE a.status='HIRED' ORDER BY a.updated_at DESC,a.id`);
