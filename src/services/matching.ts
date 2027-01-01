import type { JobView, Profile } from '../lib/types.ts';
import { json } from '../lib/types.ts';
import { validLicense, meetsDegree } from './rules.ts';
export const weights = { subject: 30, qualification: 20, location: 15, experience: 15, salary: 10, level: 5, skills: 5 };
/** What the score is worked out from. */
export type Scored = Pick<Profile, 'subject_id' | 'degree' | 'license' | 'license_expires' | 'province' | 'preferred_provinces' | 'years' | 'expected_salary' | 'level' | 'skills'>;
export function matchJob(profile: Scored | null, job: JobView) {
    if (!profile)
        return null;
    const preferred = json<string[]>(profile.preferred_provinces, []);
    const skills = json<string[]>(profile.skills, []).map(s => s.toLowerCase());
    const requiredSkills = json<string[]>(job.skills, []);
    const criteria = [
        { key: 'subject', label: 'กลุ่มสาระตรงกับความเชี่ยวชาญ', known: !!profile.subject_id, ratio: profile.subject_id === job.subject_id ? 1 : 0 },
        { key: 'qualification', label: 'คุณวุฒิและใบอนุญาต', known: !!profile.degree, ratio: profile.degree && meetsDegree(profile.degree, job.min_degree) && (!job.requires_license || validLicense(profile)) ? 1 : 0 },
        { key: 'location', label: 'พื้นที่ตรงกับความต้องการ', known: !!preferred.length || !!profile.province, ratio: preferred.includes(job.province) || profile.province === job.province ? 1 : 0 },
        { key: 'experience', label: 'ประสบการณ์สอน', known: true, ratio: job.min_years === 0 ? 1 : Math.min(profile.years / job.min_years, 1) },
        { key: 'salary', label: 'เงินเดือนที่คาดหวัง', known: profile.expected_salary !== null && job.salary_max !== null, ratio: profile.expected_salary !== null && job.salary_max !== null && profile.expected_salary <= job.salary_max ? 1 : 0 },
        { key: 'level', label: 'ระดับชั้นที่สอน', known: !!profile.level, ratio: profile.level === job.level ? 1 : 0 },
        { key: 'skills', label: 'ทักษะที่เกี่ยวข้อง', known: !!skills.length || !requiredSkills.length, ratio: !requiredSkills.length ? 1 : requiredSkills.filter(s => skills.includes(s.toLowerCase())).length / requiredSkills.length }
    ] as const;
    const counted = criteria.map(c => ({ ...c, weight: weights[c.key], points: Math.round(c.known ? c.ratio * weights[c.key] : 0) }));
    // The sum of the whole points each criterion shows, so that whoever adds them up gets the same.
    const score = counted.reduce((sum, c) => sum + c.points, 0);
    const gaps = [];
    if (profile.degree && !meetsDegree(profile.degree, job.min_degree))
        gaps.push('ต้องการคุณวุฒิขั้นต่ำ ' + job.min_degree);
    if (job.requires_license && !validLicense(profile))
        gaps.push('ตำแหน่งนี้ต้องมีใบอนุญาตครูที่ยังไม่หมดอายุ');
    if (profile.years < job.min_years)
        gaps.push(`ต้องการประสบการณ์ ${job.min_years} ปี`);
    if (!profile.degree)
        gaps.push('ยังไม่ระบุคุณวุฒิ');
    return { score, coverage: criteria.reduce((sum, c) => sum + (c.known ? weights[c.key] : 0), 0), gaps, criteria: counted };
}
