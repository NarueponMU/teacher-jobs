import Link from 'next/link';
import { ArrowRight, Bookmark, CalendarDays, FileText, School, Search, UserRound } from 'lucide-react';
import type { ApplicationView, Profile } from '@/lib/types';
import { applicationLabels } from '@/messages/th';
import { isPartDone, profileSections } from '@/lib/profile-form';
import { APPLICATION_STEPS, applicationProgress } from '@/services/journey';
import type { StopId, teacherJourney } from '@/services/journey';
import type { InterviewView } from './portal-widgets';
import { JourneySection, NextMeetings, SheetHeading } from './journey-panel';
import { FoundProfileArt, JourneyScene, LetterArt, TeacherPortrait } from './paper-art';
import { SubjectIcon } from './subject-icon';
import { Badge, JobCard, SectionHeading } from './ui';

type Journey = ReturnType<typeof teacherJourney<InterviewView>>;
const stopIcons: Record<StopId, typeof School> = { profile: UserRound, jobs: Search, applications: FileText, interview: CalendarDays, job: School };

/** The teacher's own way to a new classroom: the one thing to do next, and the five stops with what stands at each. */
export function JourneyPanel({ greeting, journey, profile }: { greeting: string; journey: Journey; profile: Profile | null }) {
    const { here, arrived, percent } = journey;
    return <JourneySection title={greeting} route="เส้นทางสู่ห้องเรียนใหม่" icons={stopIcons} journey={journey} picture={<>
        <JourneyScene here={here} arrived={arrived}/>
        <TeacherPortrait done={profileSections(profile).filter(isPartDone).map(section => section.id)} percent={percent} subject={profile?.subject_id ?? ''}/>
    </>}/>;
}

/** Up to three openings on their subjects' papers: the best match first, or the newest while there is no profile to match. */
export function MatchingJobs({ journey, total, profile, saved }: { journey: Journey; total: number; profile: Profile | null; saved: string[] }) {
    const jobs = journey.open.slice(0, 3), ready = journey.stops[0].state === 'done';
    return <section className="overview-section" aria-labelledby="matching-title">
        <SectionHeading title={profile ? 'งานที่ตรงกับคุณ' : 'งานที่เปิดรับตอนนี้'} titleId="matching-title" action={<div className="overview-links">
            {saved.length > 0 && <Link className="text-link" href="/teacher/saved"><Bookmark size={16} aria-hidden="true"/>บันทึกไว้ {saved.length} งาน</Link>}
            {total > 0 && <Link className="text-link" href={profile ? '/jobs?sort=recommended' : '/jobs'}>ดูงานทั้งหมด<ArrowRight size={16} aria-hidden="true"/></Link>}
        </div>}/>
        {jobs.length ? <ul className="board-notes">
            {jobs.map(job => <li key={job.id} className="note" data-subject={job.subject_id}>
                <JobCard job={job} profile={profile} saved={saved.includes(job.id)} viewer="TEACHER" subjectLine={<p className="note-subject"><SubjectIcon id={job.subject_id}/>{job.subject_name}</p>}/>
            </li>)}
        </ul> : <NoOpenings applied={total > 0} ready={ready} found={journey.found}/>}
    </section>;
}

/** With nothing to apply for, what is left is being found by a school, once there is a profile to find. */
function NoOpenings({ applied, ready, found }: { applied: boolean; ready: boolean; found: boolean }) {
    return <div className="note open-note">
        <div className="open-note-art"><FoundProfileArt/></div>
        <div className="open-note-text">
            <h3>{applied ? 'คุณสมัครครบทุกงานที่เปิดรับแล้ว' : 'ตอนนี้ยังไม่มีงานเปิดรับ'}</h3>
            <p>{!ready ? 'ทำโปรไฟล์ไว้ก่อน พอมีงานเปิดรับจะได้สมัครทันที ระหว่างนี้ลองทำความรู้จักโรงเรียนที่สนใจ'
                : found ? 'โรงเรียนที่ผ่านการยืนยันค้นพบโปรไฟล์ของคุณได้แล้ว ระหว่างนี้ลองทำความรู้จักโรงเรียนที่สนใจ'
                : 'ให้โรงเรียนเป็นฝ่ายเจอคุณได้ เปิดให้ค้นพบแล้ว โรงเรียนที่ผ่านการยืนยันจะเห็นความเชี่ยวชาญและจังหวัดของคุณ'}</p>
            <div className="open-note-actions">
                {ready && !found ? <Link href="/teacher/profile?part=wishes" className="btn">เปิดให้โรงเรียนค้นพบฉัน</Link> : <Link href="/schools" className="btn">ดูโรงเรียนทั้งหมด</Link>}
            </div>
        </div>
    </div>;
}

/** What was sent and what is coming up; one sheet about both until the first application. */
export function SentAndUpcoming({ applications, upcoming, openings }: { applications: ApplicationView[]; upcoming: InterviewView[]; openings: boolean }) {
    if (!applications.length)
        return <section className="overview-section overview-first" aria-labelledby="sent-title">
            <div className="overview-letter"><LetterArt written={3}/></div>
            <div>
                <h2 id="sent-title">ใบสมัครและนัดสัมภาษณ์</h2>
                <p>ส่งใบสมัครใบแรกแล้ว ที่ตรงนี้จะบอกว่าโรงเรียนพิจารณาถึงขั้นไหน และมีนัดสัมภาษณ์วันไหน</p>
                {openings && <Link href="/jobs?sort=recommended" className="text-link">เลือกงานแรกที่จะสมัคร<ArrowRight size={16} aria-hidden="true"/></Link>}
            </div>
        </section>;
    return <div className="overview-section overview-pair">
        <section className="overview-sheet" aria-labelledby="sent-title">
            <SheetHeading id="sent-title" title="ใบสมัครล่าสุดของคุณ" href="/teacher/applications" more="ดูใบสมัครทั้งหมด"/>
            <ul className="sent-list">{applications.slice(0, 4).map(a => {
                const steps = applicationProgress(a.status);
                return <li key={a.id} data-subject={a.subject_id}><Link href={`/teacher/applications/${a.id}`}>
                    <span className="sent-subject"><SubjectIcon id={a.subject_id}/></span>
                    <span className="sent-name"><b>{a.job_title}</b><span>{a.school_name}</span></span>
                    <span className="sent-status"><Badge tone={steps ? 'cream' : 'gray'}>{applicationLabels[a.status]}</Badge>
                        {steps > 0 && <span className="sent-steps" aria-hidden="true">{Array.from({ length: APPLICATION_STEPS }, (_, i) => <i key={i} data-on={i < steps || undefined}/>)}</span>}</span>
                </Link></li>;
            })}</ul>
        </section>
        <section className="overview-sheet" aria-labelledby="meeting-title">
            <SheetHeading id="meeting-title" title="นัดสัมภาษณ์ถัดไป" href="/teacher/interviews" more="ดูนัดทั้งหมด"/>
            <NextMeetings meetings={upcoming} page="/teacher/applications" about={i => [i.job_title, i.school_name]} none="ยังไม่มีนัดที่กำลังจะถึง เมื่อโรงเรียนนัดคุณ วันและเวลาจะอยู่ตรงนี้"/>
        </section>
    </div>;
}
