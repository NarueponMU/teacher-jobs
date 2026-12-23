import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Baby, BookOpen, Calculator, Compass, FlaskConical, Globe, Hammer, HandHeart, Heart, Languages, Monitor, Music, Palette } from 'lucide-react';
import { FoundProfileArt, SubjectArt } from './paper-art';
import { ButtonLink, JobCard, SectionHeading } from './ui';
import type { JobView, Profile, Subject } from '@/lib/types';

/** One icon per subject. Its colours come from `data-subject` in globals.css. */
const subjectIcons: Record<string, typeof BookOpen> = {
    math: Calculator, english: Languages, science: FlaskConical, thai: BookOpen, coding: Monitor, early: Baby, art: Palette,
    social: Globe, health: Heart, career: Hammer, special: HandHeart, music: Music, guidance: Compass,
};
const featuredSubjects = ['math', 'english', 'science', 'thai', 'coding', 'early', 'art', 'social'];
const shortSubjectNames: Record<string, string> = { 'วิทยาศาสตร์และเทคโนโลยี': 'วิทยาศาสตร์ฯ', 'สังคมศึกษา ศาสนา และวัฒนธรรม': 'สังคมศึกษาฯ' };
const shortSubjectName = (name: string) => shortSubjectNames[name] ?? name;
const quickFilters = [
    { href: '/jobs?experience=new', label: 'ยินดีรับครูจบใหม่' },
    { href: '/jobs?type=งานประจำ', label: 'งานประจำ' },
    { href: '/jobs?license=no', label: 'ยังไม่มีใบอนุญาตก็สมัครได้' },
    { href: '/jobs?sort=closing', label: 'ใกล้ปิดรับสมัคร' },
];
const nth = (index: number) => ({ '--i': index }) as CSSProperties;

function SubjectIcon({ id }: { id: string }) {
    const Icon = subjectIcons[id] ?? BookOpen;
    return <Icon size={20} aria-hidden="true"/>;
}

/** The newest openings as notes on the chalkboard, each on its subject's coloured paper. */
export function OpeningsBoard({ jobs, profile = null, saved = [], loggedIn = false }: {
    jobs: JobView[];
    profile?: Profile | null;
    saved?: string[];
    loggedIn?: boolean;
}) {
    return <section className="container content-section home-jobs" aria-labelledby="board-title">
        <div className="notice-board">
            <div className="board-head">
                <div>
                    <h2 id="board-title">กระดานประกาศรับครู</h2>
                    <p>{jobs.length ? `${jobs.length} ตำแหน่งจากโรงเรียนที่ผ่านการยืนยัน` : 'ยังไม่มีประกาศที่เปิดรับในตอนนี้'}</p>
                </div>
                {jobs.length > 0 && <Link href="/jobs" className="board-all">ดูงานทั้งหมด<ArrowRight size={16} aria-hidden="true"/></Link>}
            </div>
            {jobs.length ? <>
                <nav aria-label="ทางลัดตัวกรองงาน">
                    <ul className="quick-filters">
                        {quickFilters.map(f => <li key={f.href}><Link href={f.href}>{f.label}</Link></li>)}
                    </ul>
                </nav>
                <ul className="board-notes">
                    {jobs.slice(0, 6).map((job, index) => <li key={job.id} className="note" data-subject={job.subject_id} style={nth(index)}>
                        <JobCard job={job} profile={profile} saved={saved.includes(job.id)} loggedIn={loggedIn}
                            subjectLine={<p className="note-subject"><SubjectIcon id={job.subject_id}/>{shortSubjectName(job.subject_name)}</p>}/>
                    </li>)}
                </ul>
            </> : <OpenNote loggedIn={loggedIn}/>}
        </div>
    </section>;
}

/** What the board says while nothing is open: the one thing a teacher can do today that a school will see. */
function OpenNote({ loggedIn }: { loggedIn: boolean }) {
    return <div className="note open-note" style={nth(0)}>
        <div className="open-note-art"><FoundProfileArt/></div>
        <div className="open-note-text">
            <h3>ให้โรงเรียนเป็นฝ่ายเจอคุณ</h3>
            <p>สร้างโปรไฟล์แล้วอนุญาตให้ค้นพบ โรงเรียนที่ผ่านการยืนยันจะเห็นความเชี่ยวชาญและจังหวัดของคุณ<span className="nowrap">ระหว่างรอประกาศใหม่</span></p>
            <div className="open-note-actions">
                {loggedIn ? <ButtonLink href="/teacher/profile">ไปที่โปรไฟล์ของฉัน</ButtonLink> : <ButtonLink href="/register">สร้างโปรไฟล์ครู</ButtonLink>}
                <Link href="/for-schools" className="text-link">ลงประกาศสำหรับโรงเรียน<ArrowRight size={16} aria-hidden="true"/></Link>
            </div>
        </div>
    </div>;
}

/** A paper pocket for each subject, with the things its teacher uses standing in it. */
export function SubjectIndex({ subjects, jobs }: { subjects: Subject[]; jobs: JobView[] }): ReactNode {
    return <section className="container content-section home-subjects">
        <SectionHeading title="ค้นหาตามกลุ่มสาระ"/>
        <ul className="subject-index">
            {featuredSubjects.map(id => {
                const subject = subjects.find(s => s.id === id);
                if (!subject)
                    return null;
                const count = jobs.filter(job => job.subject_id === id).length;
                return <li key={id} data-subject={id}>
                    <Link href={'/jobs?subject=' + id}>
                        <span className="subject-index-art"><SubjectArt id={id}/></span>
                        <span className="subject-index-pocket">
                            <span className="subject-index-name">{shortSubjectName(subject.name)}</span>
                            {jobs.length > 0 && <span className="subject-index-count">{count ? `${count} ตำแหน่ง` : 'ยังไม่มีตำแหน่ง'}</span>}
                        </span>
                    </Link>
                </li>;
            })}
        </ul>
    </section>;
}
