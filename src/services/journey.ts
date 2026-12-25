import type { ApplicationStatus, ApplicationView, Interview, JobView, Profile } from '../lib/types.ts';
import { date, daysLeft } from '../lib/format.ts';
import { firstOpenPart, profileErrors, profileValues } from '../lib/profile-form.ts';
import { profileCompletion } from './rules.ts';

/* Where a teacher stands between a first profile and a classroom, and the one thing worth doing next. The stops, the
   picture and the button of /teacher all come from here, so they cannot disagree. */

export type StopId = 'profile' | 'jobs' | 'applications' | 'interview' | 'job';
export interface Stop<Id extends string = StopId> {
    id: Id;
    name: string;
    /** The number behind the stop, in words. */
    note: string;
    state: 'done' | 'here' | 'ahead';
    /** Left out while there is nothing to open. */
    href?: string;
}
export interface JourneyFacts<I extends InterviewFact = InterviewFact> {
    profile: Profile | null;
    /** The jobs open now. */
    jobs: readonly JobView[];
    /** Ids of the jobs the teacher saved. */
    saved: readonly string[];
    applications: readonly ApplicationView[];
    interviews: readonly I[];
}
type InterviewFact = Interview & { job_title: string; school_name: string };
export interface NextStep { title: string; text: string; label: string; href: string }

const DAY = 86400000;
const bangkokDay = (value: string | Date) => Math.floor((new Date(value).getTime() + 7 * 3600000) / DAY);
/** วันนี้, พรุ่งนี้ or อีก N วัน, by the calendar in Thailand. */
export function daysAway(value: string, at = new Date()) {
    const days = bangkokDay(value) - bangkokDay(at);
    return days <= 0 ? 'วันนี้' : days === 1 ? 'พรุ่งนี้' : `อีก ${days} วัน`;
}

const progress: Partial<Record<ApplicationStatus, number>> = { SUBMITTED: 1, UNDER_REVIEW: 2, SHORTLISTED: 3, INTERVIEW_SCHEDULED: 4, INTERVIEW_COMPLETED: 4, OFFERED: 5, HIRED: 5 };
export const APPLICATION_STEPS = 5;
/** How many of the five steps an application has come: sent, read, shortlisted, interview, offer. 0 once it has ended without a job. */
export const applicationProgress = (status: ApplicationStatus) => progress[status] ?? 0;

export function teacherJourney<I extends InterviewFact>({ profile, jobs, saved, applications, interviews }: JourneyFacts<I>, at = new Date()) {
    const live = applications.filter(a => a.status !== 'HIRED' && applicationProgress(a.status) > 0);
    const offers = live.filter(a => a.status === 'OFFERED');
    const waiting = live.length - offers.length;
    // A job won is where the teacher stands until they apply for another.
    const won = applications.find(a => a.status === 'HIRED' && live.every(other => other.created_at <= a.updated_at));
    const upcoming = interviews.filter(i => ['SCHEDULED', 'ACCEPTED', 'RESCHEDULE_REQUESTED'].includes(i.status) && new Date(i.starts_at) > at)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const percent = profileCompletion(profile), missing = Object.keys(profileErrors(profileValues(profile))).length;
    const profileHref = percent === 100 ? '/teacher/profile' : `/teacher/profile?part=${firstOpenPart(profile)}`;

    const here = offers.length || won ? 4
        : upcoming.length || live.some(a => applicationProgress(a.status) === 4) ? 3
        : live.length ? 2
        : missing ? 0 : 1;
    const state = (index: number): Stop['state'] => index === here ? (won && !offers.length ? 'done' : 'here') : index < here && (index > 0 || !missing) ? 'done' : 'ahead';
    const prize = offers[0] ?? won;
    const stops: Stop[] = [
        { id: 'profile', name: 'โปรไฟล์', note: percent ? `ครบ ${percent}%` : 'ยังไม่ได้เริ่ม', state: state(0), href: profileHref },
        { id: 'jobs', name: 'เลือกงาน', note: jobs.length ? `เปิดรับ ${jobs.length} ตำแหน่ง` : 'ยังไม่มีงานเปิดรับ', state: state(1), href: '/jobs?sort=recommended' },
        { id: 'applications', name: 'ใบสมัคร', note: waiting ? `รอผล ${waiting} ใบ` : applications.length ? 'ไม่มีใบที่รอผล' : 'ยังไม่มีใบสมัคร', state: state(2), href: '/teacher/applications' },
        { id: 'interview', name: 'สัมภาษณ์', note: upcoming.length ? `มีนัด ${upcoming.length} ครั้ง` : 'ยังไม่มีนัด', state: state(3), href: '/teacher/interviews' },
        { id: 'job', name: 'ได้งาน', note: offers.length ? `มี ${offers.length} ข้อเสนอ` : won ? 'ได้งานแล้ว' : 'ยังไม่มีข้อเสนอ', state: state(4), href: prize && `/teacher/applications/${prize.id}` },
    ];

    const open = jobs.filter(job => !applications.some(a => a.job_id === job.id));
    const savedNext = open.filter(job => saved.includes(job.id)).sort((a, b) => a.closes_at.localeCompare(b.closes_at))[0];
    const next = (): NextStep => {
        if (offers.length)
            return { title: `คุณได้รับข้อเสนอจาก${offers[0].school_name}`, text: `ตำแหน่ง${offers[0].job_title}`, label: 'ดูข้อเสนอ', href: `/teacher/applications/${offers[0].id}` };
        const unanswered = upcoming.find(i => i.status === 'SCHEDULED'), meeting = unanswered ?? upcoming[0];
        if (meeting) {
            const text = `${meeting.job_title} ${meeting.school_name}\n${date(meeting.starts_at, true)}`, href = `/teacher/applications/${meeting.application_id}`;
            return unanswered ? { title: 'โรงเรียนนัดสัมภาษณ์คุณแล้ว', text, label: 'ดูนัดและตอบกลับ', href }
                : { title: meeting.status === 'ACCEPTED' ? `สัมภาษณ์${daysAway(meeting.starts_at, at)}` : 'คุณขอเลื่อนนัดสัมภาษณ์ไว้', text, label: 'ดูรายละเอียดนัด', href };
        }
        if (won)
            return { title: `ยินดีด้วย คุณได้งานที่${won.school_name}`, text: `ตำแหน่ง${won.job_title}`, label: 'ดูใบสมัครที่ได้งาน', href: `/teacher/applications/${won.id}` };
        if (!percent)
            return { title: 'เริ่มจากโปรไฟล์ของคุณ', text: 'กรอกครั้งเดียว ใช้สมัครได้ทุกงาน', label: 'เริ่มทำโปรไฟล์', href: profileHref };
        if (missing)
            return { title: `อีก ${missing} ช่องก็สมัครงานได้`, text: 'กรอกครั้งเดียว ใช้สมัครได้ทุกงาน', label: 'กรอกโปรไฟล์ต่อ', href: profileHref };
        if (savedNext) {
            const days = daysLeft(savedNext.closes_at, at.getTime());
            return { title: 'สมัครงานที่คุณบันทึกไว้', text: `${savedNext.title} ${savedNext.school_name} ${days ? `ปิดรับใน ${days} วัน` : 'ปิดรับวันนี้'}`, label: 'ดูงานนี้', href: `/jobs/${savedNext.id}` };
        }
        if (live.length)
            return { title: 'ใบสมัครของคุณอยู่กับโรงเรียนแล้ว', text: 'ดูได้ทุกเมื่อว่าโรงเรียนพิจารณาถึงขั้นไหน', label: 'ดูใบสมัครของฉัน', href: '/teacher/applications' };
        if (open.length)
            return { title: 'เลือกงานที่ใช่สำหรับคุณ', text: 'โปรไฟล์พร้อมสมัครแล้ว เราเรียงงานที่ตรงกับคุณที่สุดไว้ให้ก่อน', label: 'ดูงานที่ตรงกับฉัน', href: '/jobs?sort=recommended' };
        return percent === 100 ? { title: 'โปรไฟล์ของคุณพร้อมแล้ว', text: 'มีงานเปิดรับเมื่อไร คุณสมัครได้ทันที', label: 'ดูโปรไฟล์ของฉัน', href: profileHref }
            : { title: 'โปรไฟล์ของคุณพร้อมสมัครแล้ว', text: 'ระหว่างรองานเปิดรับ เติมอีกนิดให้โรงเรียนรู้จักคุณมากขึ้น', label: 'เติมโปรไฟล์ให้สมบูรณ์', href: profileHref };
    };
    /** Schools can find a teacher who allows it and is open to work (`discoverCandidates` asks for the same two). */
    const found = Boolean(profile?.discoverable && profile.open_to_work);
    return { here, arrived: here === 4, stops, next: next(), percent, upcoming, open, found };
}
