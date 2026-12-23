import Link from 'next/link';
import { ArrowRight, Bookmark, CalendarDays, Check, FileText, MapPin, School, Search, UserRound, Video } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { ApplicationView, Profile } from '@/lib/types';
import { date } from '@/lib/format';
import { applicationLabels, interviewLabels } from '@/messages/th';
import { isPartDone, profileSections } from '@/lib/profile-form';
import { APPLICATION_STEPS, applicationProgress, daysAway } from '@/services/journey';
import type { StopId, teacherJourney } from '@/services/journey';
import type { InterviewView } from './portal-widgets';
import { FoundProfileArt, JourneyScene, LetterArt, TeacherPortrait } from './paper-art';
import { SubjectIcon } from './subject-icon';
import { Badge, JobCard, SectionHeading } from './ui';

type Journey = ReturnType<typeof teacherJourney<InterviewView>>;
const stopIcons: Record<StopId, typeof School> = { profile: UserRound, jobs: Search, applications: FileText, interview: CalendarDays, job: School };
const nth = (index: number) => ({ '--i': index }) as CSSProperties;

/** The teacher's own way to a new classroom: the one thing to do next, and the five stops with what stands at each. */
export function JourneyPanel({ greeting, journey, profile }: { greeting: string; journey: Journey; profile: Profile | null }) {
    const { here, arrived, stops, next, percent } = journey;
    return <section className="journey" aria-label="ภาพรวมของคุณ" style={{ '--here': here } as CSSProperties}>
        <div className="journey-view">
            <div className="journey-next">
                <h1>{greeting}</h1>
                <h2>{next.title}</h2>
                <p>{next.text}</p>
                <Link href={next.href} className="btn">{next.label}<ArrowRight size={18} aria-hidden="true"/></Link>
            </div>
            <div className="journey-picture">
                <JourneyScene here={here} arrived={arrived}/>
                <TeacherPortrait done={profileSections(profile).filter(isPartDone).map(section => section.id)} percent={percent} subject={profile?.subject_id ?? ''}/>
            </div>
            <svg className="journey-ground" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 41V20C180 -4 330 2 520 18S880 40 1200 8V41Z"/></svg>
        </div>
        <ol className="journey-stops" aria-label="เส้นทางสู่ห้องเรียนใหม่">
            {stops.map(({ id, name, note, state, href }, index) => {
                const Icon = stopIcons[id];
                const inside = <>
                    <span className="stop-pin"><Icon size={24} aria-hidden="true"/>{state === 'done' && <span className="stop-tick"><Check size={14} strokeWidth={3.4} aria-hidden="true"/></span>}</span>
                    <span className="stop-name">{name}</span>
                    <span className="stop-note">{note}</span>
                    {state === 'here' ? <span className="stop-here">คุณอยู่ตรงนี้</span> : state === 'done' && <span className="sr-only">ผ่านแล้ว</span>}
                </>;
                return <li key={id} data-stop={id} data-state={state} data-walked={index < here || undefined} style={nth(index)}>
                    {href ? <Link href={href} className="stop" aria-current={state === 'here' ? 'step' : undefined}>{inside}</Link> : <span className="stop">{inside}</span>}
                </li>;
            })}
        </ol>
    </section>;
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
                <JobCard job={job} profile={profile} saved={saved.includes(job.id)} loggedIn subjectLine={<p className="note-subject"><SubjectIcon id={job.subject_id}/>{job.subject_name}</p>}/>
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
            <Heading id="sent-title" title="ใบสมัครล่าสุดของคุณ" href="/teacher/applications" more="ดูใบสมัครทั้งหมด"/>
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
            <Heading id="meeting-title" title="นัดสัมภาษณ์ถัดไป" href="/teacher/interviews" more="ดูนัดทั้งหมด"/>
            {upcoming.length ? <ul className="meeting-list">{upcoming.slice(0, 2).map(i => {
                const [day, month] = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(i.starts_at)).split(' ');
                const time = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).format(new Date(i.starts_at));
                return <li key={i.id}><Link href={`/teacher/applications/${i.application_id}`}>
                    <span className="calendar-leaf" aria-hidden="true"><small>{month}</small><b>{day}</b></span>
                    <span className="meeting-text">
                        <time dateTime={i.starts_at}><span className="sr-only">{date(i.starts_at)} </span>{daysAway(i.starts_at)} {time} เวลาไทย</time>
                        <b>{i.job_title}</b><span>{i.school_name}</span>
                        <span className="meeting-how">{i.mode === 'ONLINE' ? <><Video size={16} aria-hidden="true"/>ออนไลน์</> : <><MapPin size={16} aria-hidden="true"/>{i.location || 'ที่โรงเรียน'}</>}</span>
                        <Badge tone="cream">{interviewLabels[i.status]}</Badge>
                    </span>
                </Link></li>;
            })}</ul> : <div className="meeting-none"><span className="calendar-leaf is-blank" aria-hidden="true"><small/><b/></span><p>ยังไม่มีนัดที่กำลังจะถึง เมื่อโรงเรียนนัดคุณ วันและเวลาจะอยู่ตรงนี้</p></div>}
        </section>
    </div>;
}
const Heading = ({ id, title, href, more }: { id: string; title: string; href: string; more: string }): ReactNode =>
    <div className="overview-heading"><h2 id={id}>{title}</h2><Link href={href} className="text-link">{more}<ArrowRight size={16} aria-hidden="true"/></Link></div>;
