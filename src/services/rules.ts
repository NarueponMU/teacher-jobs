import type { ApplicationStatus, Job, Profile, School } from '../lib/types.ts';
export const transitions: Record<ApplicationStatus, ApplicationStatus[]> = {
    SUBMITTED: ['UNDER_REVIEW', 'REJECTED'], UNDER_REVIEW: ['SHORTLISTED', 'REJECTED'], SHORTLISTED: ['INTERVIEW_SCHEDULED', 'REJECTED'],
    INTERVIEW_SCHEDULED: ['INTERVIEW_COMPLETED', 'REJECTED'], INTERVIEW_COMPLETED: ['OFFERED', 'REJECTED'], OFFERED: ['HIRED', 'REJECTED'], HIRED: [], REJECTED: [], WITHDRAWN: [], OFFER_DECLINED: []
};
export function canTransition(from: ApplicationStatus, to: ApplicationStatus, actor: 'TEACHER' | 'SCHOOL') {
    if (actor === 'TEACHER')
        return to === 'OFFER_DECLINED' ? from === 'OFFERED' : to === 'WITHDRAWN' && !['HIRED', 'REJECTED', 'WITHDRAWN', 'OFFER_DECLINED'].includes(from);
    return transitions[from]?.includes(to) ?? false;
}
export function isJobOpen(job: Pick<Job, 'status' | 'opens_at' | 'closes_at'>, schoolActive = 1, verified = 'VERIFIED', at = new Date()) { return job.status === 'PUBLISHED' && schoolActive === 1 && verified === 'VERIFIED' && new Date(job.opens_at) <= at && new Date(job.closes_at) > at; }
/** A school needs a district and its own description (as the profile form requires) before it can ask for verification. */
export function isSchoolProfileComplete(school: Pick<School, 'district' | 'about'>) { return school.district.trim() !== '' && school.about.trim().length >= 20; }
export function profileCompletion(p: Profile | null) {
    if (!p)
        return 0;
    const checks = [p.phone, p.headline, p.summary, p.province, p.subject_id, p.level, p.university, p.degree, p.skills !== '[]', p.expected_salary, p.experience, p.resume_id || p.portfolio_url];
    return Math.round(checks.filter(Boolean).length / checks.length * 100);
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
export function validLicense(p: Profile, at = new Date()) { return p.license === 'VALID' && (!p.license_expires || new Date(p.license_expires + 'T23:59:59+07:00') >= at); }
export function meetsDegree(degree: string, minimum: string) { const ranks: Record<string, number> = { 'ไม่จำกัด': 0, 'ปริญญาตรี': 1, 'ปริญญาโท': 2, 'ปริญญาเอก': 3 }; return minimum === 'ไม่จำกัด' || ((ranks[degree] ?? 0) >= (ranks[minimum] ?? 1)); }
