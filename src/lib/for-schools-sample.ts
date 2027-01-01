/** Fictional school, opening and applicants shown on /for-schools. Only the people are made up: every score
 *  comes from matchJob, the same function the applicant list uses, so the page cannot drift from the product. */
import type { JobView, Profile } from './types.ts';
import { matchJob } from '../services/matching.ts';

const at = '2026-01-01T00:00:00.000Z';
export const sampleSkills = ['GeoGebra', 'Google Classroom', 'จัดการชั้นเรียน', 'ออกข้อสอบ', 'โครงงานคณิตศาสตร์'];
export const sampleJob: JobView = {
    id: 'sample-job', school_id: 'sample-school', title: 'ครูคณิตศาสตร์', subject_id: 'math', subject_name: 'คณิตศาสตร์', level: 'มัธยมศึกษาตอนต้น',
    description: '', requirements: '', min_degree: 'ปริญญาตรี', min_years: 3, requires_license: 1, salary_min: 22000, salary_max: 28000,
    job_type: 'งานประจำ', vacancies: 1, skills: JSON.stringify(sampleSkills), status: 'DRAFT', published_at: null, admin_hold: '', hold_appeal: '', opens_at: at, closes_at: at,
    form_version_id: null, created_at: at, updated_at: at, school_name: 'โรงเรียนตัวอย่างวิทยา', province: 'กรุงเทพมหานคร', district: 'บางกะปิ',
    school_type: 'โรงเรียนเอกชน', verification: 'PENDING', school_active: 1, initials: 'ตย', color: 'green',
};
const teacher: Profile = {
    user_id: 'sample', phone: '', headline: '', summary: '', province: 'กรุงเทพมหานคร', subject_id: 'math', level: 'มัธยมศึกษาตอนต้น', years: 5,
    license: 'VALID', license_expires: null, university: '', degree: 'ปริญญาตรี', major: '', experience: '', skills: JSON.stringify(sampleSkills),
    preferred_provinces: '[]', expected_salary: 26000, portfolio_url: '', discoverable: 0, open_to_work: 1, resume_id: null, updated_at: at,
};
const featuredSkills = sampleSkills.slice(0, 3);
const people: { name: string; note: string; profile: Profile }[] = [
    { name: 'ธนภัทร ว.', note: 'สอน 5 ปี', profile: { ...teacher, skills: JSON.stringify(sampleSkills.slice(1)) } },
    { name: 'กานต์ธิดา ส.', note: 'สอน 2 ปี', profile: { ...teacher, years: 2, province: 'นนทบุรี', skills: JSON.stringify(featuredSkills) } },
    { name: 'ปวีณา ร.', note: 'สอน 1 ปี', profile: { ...teacher, years: 1, level: 'ประถมศึกษา', expected_salary: 30000, skills: JSON.stringify(sampleSkills.slice(0, 2)) } },
    { name: 'ณัฐวุฒิ จ.', note: 'สอน 4 ปี', profile: { ...teacher, years: 4, subject_id: 'science', province: 'ชลบุรี', skills: JSON.stringify(sampleSkills.slice(0, 1)) } },
];
export const sampleApplicants = people.map(person => ({ ...person, match: matchJob(person.profile, sampleJob)! })).sort((a, b) => b.match.score - a.match.score);

const opened = sampleApplicants.find(a => a.name === 'กานต์ธิดา ส.')!;
/** Why the opened application misses points, by criterion. */
const reasons: Partial<Record<string, string>> = {
    location: `อยู่${opened.profile.province} โรงเรียนอยู่${sampleJob.province}`,
    experience: `ต้องการประสบการณ์ ${sampleJob.min_years} ปี มี ${opened.profile.years} ปี`,
    skills: `มี ${featuredSkills.length} จาก ${sampleSkills.length} ทักษะที่ระบุ`,
};
let total = 0;
export const featured = {
    ...opened,
    /** Each criterion with the running total once it is counted. */
    criteria: opened.match.criteria.map(c => ({ key: c.key, label: c.label, weight: c.weight, points: c.points, total: total += c.points, reason: c.points < c.weight ? reasons[c.key] : undefined })),
};
