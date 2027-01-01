import type { ApplicationStatus, ApplicationView, Interview, JobView, School } from '../lib/types.ts';
import { date } from '../lib/format.ts';
import { daysAway } from './journey.ts';
import type { NextStep, Stop } from './journey.ts';
import { asksForPapers, isHeld, isJobOpen, schoolDetailsMissing } from './rules.ts';

/* Where a school stands between signing up and a new teacher, and the one thing worth doing next. The stops, the picture and
   the button of /school all come from here, as those of /teacher come from `teacherJourney`. */

export type SchoolStopId = 'profile' | 'verification' | 'jobs' | 'applicants' | 'hired';
type InterviewFact = Interview & { teacher_name: string };
export interface SchoolFacts<I extends InterviewFact = InterviewFact> {
    school: School;
    /** Owners and administrators. A recruiter works with the applicants only. */
    canManage: boolean;
    jobs: readonly JobView[];
    applications: readonly ApplicationView[];
    interviews: readonly I[];
}

const verificationNotes: Record<School['verification'], string> = { DRAFT: 'ยังไม่ส่งเอกสาร', PENDING: 'รอตรวจสอบ', NEEDS_INFO: 'ขอข้อมูลเพิ่มเติม', VERIFIED: 'ผ่านแล้ว' };
const choosing: ApplicationStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED'];
const page = (application: ApplicationView) => `/school/applicants/${application.id}`;
/** One applicant's own page, or the list of all who are at the same step. */
const pageOf = (applications: ApplicationView[], status: ApplicationStatus) => applications.length === 1 ? page(applications[0]) : `/school/applicants?status=${status}`;

export function schoolJourney<I extends InterviewFact>({ school, canManage, jobs, applications, interviews }: SchoolFacts<I>, at = new Date()) {
    const verified = school.verification === 'VERIFIED', missing = verified ? [] : schoolDetailsMissing(school);
    const withStatus = (status: ApplicationStatus) => applications.filter(a => a.status === status);
    const live = applications.filter(a => choosing.includes(a.status)), offers = withStatus('OFFERED'), hired = withStatus('HIRED'), fresh = withStatus('SUBMITTED');
    const open = jobs.filter(job => isJobOpen(job, school.active, school.verification, at)), drafts = jobs.filter(job => job.status === 'DRAFT');
    const agreed = interviews.filter(i => ['SCHEDULED', 'ACCEPTED'].includes(i.status));
    const upcoming = agreed.filter(i => new Date(i.starts_at) > at).sort((a, b) => a.starts_at.localeCompare(b.starts_at));

    // The details and the papers are the school's to send; once they are being checked, the rest goes on.
    const setup = missing.length ? 0 : asksForPapers(school) ? 1 : undefined;
    const arrived = hired.length > 0 && !live.length && !offers.length && !open.length && verified;
    const here = setup ?? (live.length ? 3 : offers.length || arrived ? 4 : verified ? 2 : 1);
    const done = [!missing.length, verified, open.length > 0 || applications.length > 0, !live.length, arrived];
    const stop = (index: number, id: SchoolStopId, name: string, note: string, href?: string): Stop<SchoolStopId> => ({
        id, name, note, href, state: index === here ? (arrived ? 'done' : 'here') : index < here && done[index] ? 'done' : 'ahead',
    });
    const last = offers.length ? pageOf(offers, 'OFFERED') : hired.length ? pageOf(hired, 'HIRED') : undefined;
    const stops = [
        stop(0, 'profile', 'ข้อมูลโรงเรียน', missing.length ? `ขาด ${missing.length} อย่าง` : 'ครบแล้ว', '/school/profile'),
        stop(1, 'verification', 'ยืนยันโรงเรียน', verificationNotes[school.verification], '/school/verification'),
        stop(2, 'jobs', 'ประกาศงาน', open.length ? `เปิดรับ ${open.length} ตำแหน่ง` : drafts.length ? `ฉบับร่าง ${drafts.length} ฉบับ` : jobs.length ? 'ไม่มีที่เปิดรับ' : 'ยังไม่มีประกาศ', '/school/jobs'),
        stop(3, 'applicants', 'คัดเลือกครู', fresh.length ? `ใบสมัครใหม่ ${fresh.length} ใบ` : live.length ? `กำลังคัดเลือก ${live.length} คน` : applications.length ? 'ไม่มีใบที่รออยู่' : 'ยังไม่มีผู้สมัคร', '/school/applicants'),
        stop(4, 'hired', 'ได้ครูใหม่', offers.length ? `เสนอจ้าง ${offers.length} คน` : hired.length ? `จ้างแล้ว ${hired.length} คน` : 'ยังไม่มีการจ้าง', last),
    ];

    /** What an applicant waits for the school to do, the one furthest along first. */
    const forApplicants = (): NextStep | undefined => {
        for (const application of withStatus('INTERVIEW_SCHEDULED')) {
            const { teacher_name: name, job_title: text } = application, href = page(application);
            const own = interviews.filter(i => i.application_id === application.id);
            const meeting = own.find(i => ['SCHEDULED', 'ACCEPTED', 'RESCHEDULE_REQUESTED'].includes(i.status));
            if (meeting?.status === 'RESCHEDULE_REQUESTED')
                return { title: `${name} ขอเลื่อนนัดสัมภาษณ์`, text, label: 'เลือกเวลาใหม่', href };
            if (!meeting)
                return { title: `${name} ยังไม่มีนัดที่ตกลงกัน`, text, label: 'นัดสัมภาษณ์อีกครั้ง', href };
            if (new Date(meeting.starts_at) <= at)
                return { title: `ถึงเวลาสัมภาษณ์ ${name} แล้ว`, text: 'สัมภาษณ์เสร็จแล้ว บันทึกไว้เพื่อไปต่อที่การเสนอจ้าง', label: 'บันทึกผลสัมภาษณ์', href };
        }
        const steps: [ApplicationStatus, one: (name: string) => string, many: (count: number) => string, label: string][] = [
            ['INTERVIEW_COMPLETED', name => `สัมภาษณ์ ${name} แล้ว จะเสนอจ้างไหม`, count => `สัมภาษณ์แล้ว ${count} คน จะเสนอจ้างใคร`, 'ตัดสินใจเสนอจ้าง'],
            ['SUBMITTED', name => `${name} ส่งใบสมัครมาใหม่`, count => `มีใบสมัครใหม่ ${count} ใบ`, 'ดูผู้สมัครใหม่'],
            ['SHORTLISTED', name => `${name} ผ่านการคัดกรองแล้ว`, count => `ผ่านการคัดกรองแล้ว ${count} คน`, 'นัดสัมภาษณ์'],
            ['UNDER_REVIEW', name => `คุณกำลังพิจารณา ${name}`, count => `คุณกำลังพิจารณาอยู่ ${count} คน`, 'คัดเลือกต่อ'],
        ];
        for (const [status, one, many, label] of steps) {
            const those = withStatus(status);
            if (those.length)
                return { title: those.length === 1 ? one(those[0].teacher_name) : many(those.length), text: [...new Set(those.map(a => a.job_title))].slice(0, 2).join(', '), label, href: pageOf(those, status) };
        }
        if (offers.length)
            return { title: `รอคำตอบจาก ${offers[0].teacher_name}`, text: 'คุณครูตอบรับได้เองในใบสมัคร ถ้าตกลงกันทางอื่นแล้ว คุณยืนยันการจ้างให้ได้', label: 'เปิดใบสมัคร', href: page(offers[0]) };
        if (upcoming.length)
            return { title: `สัมภาษณ์ ${upcoming[0].teacher_name} ${daysAway(upcoming[0].starts_at, at)}`, text: date(upcoming[0].starts_at, true), label: 'ดูนัดสัมภาษณ์', href: `/school/applicants/${upcoming[0].application_id}` };
    };
    const forSetup = (): NextStep | undefined => {
        if (missing.length)
            return { title: 'เริ่มจากข้อมูลโรงเรียน', text: `ยังขาด${missing.join('และ')} ใช้ยืนยันว่าโรงเรียนมีอยู่จริง และให้คุณครูได้รู้จัก`, label: 'เติมข้อมูลโรงเรียน', href: '/school/profile' };
        if (school.verification === 'NEEDS_INFO')
            return { title: 'ทีมงานขอข้อมูลเพิ่มเติม', text: school.verification_note || 'ส่งเอกสารอีกครั้งเพื่อให้ทีมงานตรวจสอบ', label: 'ส่งข้อมูลเพิ่มเติม', href: '/school/verification' };
        if (school.verification === 'DRAFT')
            return { title: 'ยืนยันว่าเป็นโรงเรียนของคุณ', text: 'แนบเอกสาร PDF หนึ่งฉบับ ผ่านแล้วจึงเผยแพร่ประกาศงานได้', label: 'ส่งเอกสารยืนยัน', href: '/school/verification' };
    };
    const forPosts = (): NextStep => {
        const current = drafts.find(job => new Date(job.closes_at) > at);
        if (!verified)
            return drafts.length ? { title: 'ประกาศฉบับร่างพร้อมแล้ว', text: 'ทีมงานกำลังตรวจสอบโรงเรียน ผ่านเมื่อไรก็เผยแพร่ได้ทันที', label: 'ดูฉบับร่าง', href: '/school/jobs' }
                : { title: 'ระหว่างรอผล เตรียมประกาศไว้ก่อน', text: 'บันทึกเป็นฉบับร่างได้เลย ผ่านการยืนยันเมื่อไรก็เผยแพร่ได้ทันที', label: 'เตรียมประกาศงาน', href: '/school/jobs/new' };
        if (current)
            return { title: 'ประกาศพร้อมเผยแพร่แล้ว', text: `${current.title} ปิดรับ ${date(current.closes_at)}`, label: 'ไปเผยแพร่ประกาศ', href: '/school/jobs' };
        if (open.length)
            return { title: `ประกาศเปิดรับอยู่ ${open.length} ตำแหน่ง`, text: 'ไม่ต้องรอใบสมัครอย่างเดียว ชวนครูที่ตรงกับตำแหน่งได้เลย', label: 'หาครูที่ตรงกับตำแหน่ง', href: `/school/candidates?job=${open[0].id}` };
        if (arrived)
            return { title: hired.length === 1 ? `ยินดีด้วย ได้ ${hired[0].teacher_name} มาร่วมทีมแล้ว` : `ยินดีด้วย ได้ครูใหม่แล้ว ${hired.length} คน`, text: 'มีตำแหน่งต่อไปเมื่อไร ลงประกาศได้เลย', label: 'ลงประกาศตำแหน่งต่อไป', href: '/school/jobs/new' };
        if (drafts.length)
            return { title: 'ฉบับร่างเลยวันปิดรับแล้ว', text: `${drafts[0].title} เลือกวันปิดรับใหม่ก่อนเผยแพร่`, label: 'แก้วันปิดรับสมัคร', href: `/school/jobs/${drafts[0].id}/edit` };
        const held = jobs.find(isHeld);
        if (held)
            return { title: 'ทีมงานพักประกาศของคุณไว้', text: `${held.title}: ${held.admin_hold}`, label: 'ดูประกาศงาน', href: '/school/jobs' };
        return jobs.length ? { title: 'ตอนนี้ไม่มีประกาศที่เปิดรับ', text: 'เปิดประกาศที่พักไว้อีกครั้ง หรือลงประกาศใหม่', label: 'ดูประกาศงาน', href: '/school/jobs' }
            : { title: 'ลงประกาศงานแรกได้แล้ว', text: 'บอกตำแหน่ง คุณสมบัติ และสิ่งที่คุณครูจะได้รับ', label: 'สร้างประกาศงาน', href: '/school/jobs/new' };
    };
    const forRecruiter = (): NextStep => {
        if (!verified)
            return { title: 'โรงเรียนยังไม่ผ่านการยืนยัน', text: 'เจ้าของหรือผู้ดูแลโรงเรียนเป็นผู้ส่งเอกสาร ผ่านแล้วจึงเปิดรับสมัครได้', label: 'ดูสถานะ', href: '/school/verification' };
        if (open.length)
            return forPosts();
        return arrived ? { title: `ยินดีด้วย ได้ครูใหม่แล้ว ${hired.length} คน`, text: 'ตอนนี้ไม่มีประกาศที่เปิดรับ', label: hired.length === 1 ? 'ดูใบสมัครที่จ้าง' : 'ดูประกาศงาน', href: hired.length === 1 ? page(hired[0]) : '/school/jobs' }
            : { title: 'ตอนนี้ไม่มีประกาศที่เปิดรับ', text: 'เจ้าของหรือผู้ดูแลโรงเรียนเป็นผู้ลงประกาศ', label: 'ดูประกาศงาน', href: '/school/jobs' };
    };
    const next = canManage ? forSetup() ?? forApplicants() ?? forPosts() : forApplicants() ?? forRecruiter();
    /** What the school has done so far: each is a piece of its picture. */
    const built = { profile: !missing.length, verification: verified, jobs: open.length > 0, applicants: live.length, hired: hired.length > 0 };
    /** From the first post on there is something to follow; before that, every number would be zero. */
    const started = applications.length > 0 || jobs.some(job => job.published_at !== null && job.status !== 'DRAFT');
    return { here, arrived, stops, next, built, open, upcoming, started };
}
