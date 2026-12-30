import type { ApplicationStatus, Job, JobView, Profile, School } from '../lib/types.ts';
import { profileSections } from '../lib/profile-form.ts';
import type { ProfilePart } from '../lib/profile-form.ts';
export { profileSections };
export const transitions: Record<ApplicationStatus, ApplicationStatus[]> = {
    SUBMITTED: ['UNDER_REVIEW', 'REJECTED'], UNDER_REVIEW: ['SHORTLISTED', 'REJECTED'], SHORTLISTED: ['INTERVIEW_SCHEDULED', 'REJECTED'],
    INTERVIEW_SCHEDULED: ['INTERVIEW_COMPLETED', 'REJECTED'], INTERVIEW_COMPLETED: ['OFFERED', 'REJECTED'], OFFERED: ['HIRED', 'REJECTED'], HIRED: [], REJECTED: [], WITHDRAWN: [], OFFER_DECLINED: []
};
export function canTransition(from: ApplicationStatus, to: ApplicationStatus, actor: 'TEACHER' | 'SCHOOL') {
    if (actor === 'TEACHER')
        return ['HIRED', 'OFFER_DECLINED'].includes(to) ? from === 'OFFERED' : to === 'WITHDRAWN' && !['HIRED', 'REJECTED', 'WITHDRAWN', 'OFFER_DECLINED'].includes(from);
    return transitions[from]?.includes(to) ?? false;
}
export function isJobOpen(job: Pick<Job, 'status' | 'opens_at' | 'closes_at'>, schoolActive = 1, verified = 'VERIFIED', at = new Date()) { return job.status === 'PUBLISHED' && schoolActive === 1 && verified === 'VERIFIED' && new Date(job.opens_at) <= at && new Date(job.closes_at) > at; }
/** Whether anyone may read this post: it was published, by a school that is verified and not suspended. It stays readable after it closes. */
export const isJobPublic = (job: Pick<JobView, 'published_at' | 'school_active' | 'verification'>) => !!job.published_at && !!job.school_active && job.verification === 'VERIFIED';
/** Why nobody can be hired for this job now, if so: an offer stays open while its places fill up with others. */
export function offerProblem(job: Pick<JobView, 'vacancies' | 'school_active'>, hired: number) {
    if (!job.school_active)
        return 'โรงเรียนนี้ถูกระงับการใช้งานอยู่';
    if (hired >= job.vacancies)
        return 'ตำแหน่งนี้รับครบจำนวนแล้ว';
}
/** What a school has yet to say about itself (as the form for it requires) before it can ask for verification. */
export function schoolDetailsMissing(school: Pick<School, 'district' | 'about'>) {
    return [...(school.district.trim() ? [] : ['อำเภอ']), ...(school.about.trim().length >= 20 ? [] : ['คำแนะนำโรงเรียน'])];
}
export const isSchoolProfileComplete = (school: Pick<School, 'district' | 'about'>) => !schoolDetailsMissing(school).length;
/** What the papers prove about a school. Changing any of it once verified takes new papers, and the open posts are hidden until those are checked. */
const identity = ['name', 'school_type', 'province'] as const;
export const identityChanges = (old: Pick<School, typeof identity[number]>, changed: Pick<School, typeof identity[number]>) => identity.filter(field => old[field] !== changed[field]);
/** The papers are the school's to send: none have been yet, or more were asked for. */
export const asksForPapers = (school: Pick<School, 'verification'>) => ['DRAFT', 'NEEDS_INFO'].includes(school.verification);
export function profileCompletion(p: Parameters<typeof profileSections>[0]) {
    const sections = profileSections(p);
    const sum = (of: 'filled' | 'total') => sections.reduce((all, section) => all + section[of], 0);
    return Math.round(sum('filled') / sum('total') * 100);
}
export function applicationMissing(p: Profile | null) {
    if (!p)
        return ['โปรไฟล์'];
    const missing = [];
    if (!p.phone)
        missing.push('เบอร์โทรศัพท์');
    if (!p.subject_id)
        missing.push('กลุ่มสาระ');
    if (!p.level)
        missing.push('ระดับชั้น');
    if (!p.university || !p.degree)
        missing.push('ประวัติการศึกษา');
    return missing;
}
export function validLicense(p: Pick<Profile, 'license' | 'license_expires'>, at = new Date()) { return p.license === 'VALID' && (!p.license_expires || new Date(p.license_expires + 'T23:59:59+07:00') >= at); }
export function meetsDegree(degree: string, minimum: string) { const ranks: Record<string, number> = { 'ไม่จำกัด': 0, 'ปริญญาตรี': 1, 'ปริญญาโท': 2, 'ปริญญาเอก': 3 }; return minimum === 'ไม่จำกัด' || ((ranks[degree] ?? 0) >= (ranks[minimum] ?? 1)); }
/** What stands between this teacher and applying for this job, and the part of the profile that has it. `applyToJob` checks the same rules. */
export function applicationNeeds(p: Pick<Profile, 'phone' | 'subject_id' | 'level' | 'university' | 'degree' | 'license' | 'license_expires'> | null, job: Pick<Job, 'min_degree' | 'requires_license'>) {
    const needs: { part: ProfilePart; text: string }[] = [];
    if (!p?.phone)
        needs.push({ part: 'contact', text: 'เบอร์โทรศัพท์' });
    if (!p?.subject_id)
        needs.push({ part: 'teaching', text: 'กลุ่มสาระที่สอน' });
    if (!p?.level)
        needs.push({ part: 'teaching', text: 'ระดับชั้นที่อยากสอน' });
    if (!p?.university || !p.degree)
        needs.push({ part: 'education', text: 'ประวัติการศึกษา' });
    else if (!meetsDegree(p.degree, job.min_degree))
        needs.push({ part: 'education', text: `วุฒิขั้นต่ำ${job.min_degree} (ในโปรไฟล์ของคุณคือ${p.degree})` });
    if (job.requires_license && !(p && validLicense(p)))
        needs.push({ part: 'education', text: 'ใบอนุญาตประกอบวิชาชีพครูที่ยังไม่หมดอายุ' });
    return needs;
}
