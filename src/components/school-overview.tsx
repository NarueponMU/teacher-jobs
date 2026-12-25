import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, Plus, School, ShieldCheck, UserRoundCheck, UsersRound } from 'lucide-react';
import type { ApplicationStatus, ApplicationView } from '@/lib/types';
import { applicationLabels } from '@/messages/th';
import { APPLICATION_STEPS, applicationProgress } from '@/services/journey';
import type { SchoolStopId, schoolJourney } from '@/services/school-journey';
import type { InterviewView } from './portal-widgets';
import { JourneySection, NextMeetings, SheetHeading } from './journey-panel';
import { LetterArt, SchoolScene } from './paper-art';
import { SubjectIcon } from './subject-icon';
import { Badge } from './ui';

type Journey = ReturnType<typeof schoolJourney<InterviewView>>;
const stopIcons: Record<SchoolStopId, typeof School> = { profile: School, verification: ShieldCheck, jobs: BriefcaseBusiness, applicants: UsersRound, hired: UserRoundCheck };
const NEW_JOB = '/school/jobs/new';

/** The school's way to a new teacher: the one thing to do next, and the five stops with what stands at each. */
export function SchoolJourneyPanel({ name, journey, canManage }: { name: string; journey: Journey; canManage: boolean }) {
    // Whoever posts often should not have to go through the list of posts first.
    const shortcut = canManage && journey.started && journey.next.href !== NEW_JOB;
    return <JourneySection title={name} route="เส้นทางสู่ครูใหม่" icons={stopIcons} journey={journey} picture={<SchoolScene here={journey.here} arrived={journey.arrived} built={journey.built}/>}
        more={shortcut && <Link href={NEW_JOB} className="text-link journey-more"><Plus size={17} aria-hidden="true"/>สร้างประกาศงาน</Link>}/>;
}

const counted: [string, ApplicationStatus[]][] = [
    ['ใบสมัครใหม่', ['SUBMITTED']], ['กำลังพิจารณา', ['UNDER_REVIEW']], ['ผ่านการคัดกรอง', ['SHORTLISTED']],
    ['ขั้นสัมภาษณ์', ['INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED']], ['เสนอการจ้าง', ['OFFERED']], ['จ้างงานแล้ว', ['HIRED']],
];

/** Who has applied and who comes in for an interview; one sheet about both until the first post is out. */
export function Applicants({ applications, journey, canManage }: { applications: ApplicationView[]; journey: Journey; canManage: boolean }) {
    if (!journey.started)
        return <section className="overview-section overview-first" aria-labelledby="applicants-title">
            <div className="overview-letter"><LetterArt written={3}/></div>
            <div>
                <h2 id="applicants-title">ใบสมัครและนัดสัมภาษณ์</h2>
                <p>เผยแพร่ประกาศแรกแล้ว ที่ตรงนี้จะบอกว่าใครสมัครเข้ามา ถึงขั้นไหน และมีนัดสัมภาษณ์วันไหน</p>
                {canManage && journey.here < 2 && journey.stops[2].note === 'ยังไม่มีประกาศ' && journey.next.href !== NEW_JOB
                    && <Link href={NEW_JOB} className="text-link">เตรียมประกาศฉบับร่างไว้ก่อนก็ได้<ArrowRight size={16} aria-hidden="true"/></Link>}
            </div>
        </section>;
    return <>
        <div className="overview-section overview-pair">
            <section className="overview-sheet" aria-labelledby="applicants-title">
                <SheetHeading id="applicants-title" title="ผู้สมัครล่าสุด" href="/school/applicants" more="ดูผู้สมัครทั้งหมด"/>
                {applications.length ? <ul className="sent-list">{applications.slice(0, 4).map(a => {
                    const steps = applicationProgress(a.status);
                    return <li key={a.id} data-subject={a.subject_id}><Link href={`/school/applicants/${a.id}`}>
                        <span className="sent-subject"><SubjectIcon id={a.subject_id}/></span>
                        <span className="sent-name"><b>{a.teacher_name}</b><span>{a.job_title}</span></span>
                        <span className="sent-status"><Badge tone={steps ? 'cream' : 'gray'}>{applicationLabels[a.status]}</Badge>
                            {steps > 0 && <span className="sent-steps" aria-hidden="true">{Array.from({ length: APPLICATION_STEPS }, (_, i) => <i key={i} data-on={i < steps || undefined}/>)}</span>}</span>
                    </Link></li>;
                })}</ul> : <p className="overview-none">ยังไม่มีผู้สมัคร เมื่อมีคุณครูสมัครเข้ามา เราจะแจ้งที่กระดิ่ง และชื่อจะอยู่ตรงนี้</p>}
            </section>
            <section className="overview-sheet" aria-labelledby="meeting-title">
                <SheetHeading id="meeting-title" title="นัดสัมภาษณ์ถัดไป" href="/school/interviews" more="ดูนัดทั้งหมด"/>
                <NextMeetings meetings={journey.upcoming} page="/school/applicants" about={i => [i.teacher_name, i.job_title]} none="ยังไม่มีนัดที่กำลังจะถึง นัดได้จากใบสมัครของคนที่ผ่านการคัดกรอง"/>
            </section>
        </div>
        {applications.length > 0 && <section className="overview-section overview-sheet" aria-labelledby="counts-title">
            <div className="overview-heading"><h2 id="counts-title">ผู้สมัครแต่ละขั้น</h2></div>
            <dl className="step-counts">{counted.map(([label, statuses]) => {
                const count = applications.filter(a => statuses.includes(a.status)).length;
                return <div key={label} data-none={!count || undefined}><dt>{label}</dt><dd>{count}</dd></div>;
            })}</dl>
        </section>}
    </>;
}
