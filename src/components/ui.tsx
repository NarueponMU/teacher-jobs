import Link from 'next/link';
import { ArrowRight, Check, GraduationCap, MapPin, ShieldCheck, BriefcaseBusiness, Sparkles, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import type { JobView, School, Profile, Role } from '@/lib/types';
import { salary, payRange, closingIn, daysLeft } from '@/lib/format';
import { searchName } from '@/lib/job-search';
import { monogram } from '@/lib/schools';
import { markedParts } from '@/lib/search-terms';
import { matchJob } from '@/services/matching';
import { SaveButton } from './actions';
import { SubjectIcon } from './subject-icon';
export function Brand({ inverse = false, href = '/' }: {
    inverse?: boolean;
    href?: string;
}) { return <Link href={href} className={`brand ${inverse ? 'inverse' : ''}`} aria-label="TeachMatch หน้าหลัก"><span className="brand-mark"><GraduationCap size={25}/></span><span>Teach<span className="brand-light">Match</span><small>พื้นที่ของครูและโอกาสใหม่</small></span></Link>; }
export function ButtonLink({ href, children, variant = '', className = '' }: {
    href: string;
    children: ReactNode;
    variant?: string;
    className?: string;
}) { return <Link href={href} className={`btn ${variant ? `btn-${variant}` : ''} ${className}`}>{children}</Link>; }
export function Badge({ children, tone = 'green' }: {
    children: ReactNode;
    tone?: string;
}) { return <span className={`badge badge-${tone}`}>{children}</span>; }
export function SchoolLogo({ school, size = '' }: {
    school: Pick<School, 'initials' | 'color'> & ({ name: string } | { school_name: string });
    size?: string;
}) { return <div className={`school-logo logo-${school.color} ${size}`} aria-hidden="true"><b>{monogram({ name: 'school_name' in school ? school.school_name : school.name, initials: school.initials })}</b></div>; }
export function Verified({ label = true }: {
    label?: boolean;
}) { return <span className="verified" title="โรงเรียนผ่านการตรวจสอบข้อมูล"><ShieldCheck size={14}/>{label ? 'ยืนยันโรงเรียนแล้ว' : <span className="sr-only">ยืนยันโรงเรียนแล้ว</span>}</span>; }
export function SectionHeading({ eyebrow, title, titleId, description, action }: {
    eyebrow?: string;
    title: string;
    titleId?: string;
    description?: string;
    action?: ReactNode;
}) { return <div className="section-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2 id={titleId}>{title}</h2>{description && <p className="muted">{description}</p>}</div>{action}</div>; }
export function PageHeading({ eyebrow, title, description, action }: {
    eyebrow?: string;
    title: string;
    description?: string;
    action?: ReactNode;
}) { return <div className="page-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>{action}</div>; }
/** Two views of one menu entry, each with its own address. */
function SectionTabs({ label, tabs, current }: {
    label: string;
    /** `note` says how things stand on a page that is not open. */
    tabs: [href: string, name: string, note?: ReactNode][];
    current: string;
}) { return <nav className="section-tabs" aria-label={label}>{tabs.map(([href, name, note]) => <Link key={href} href={href} aria-current={href === current ? 'page' : undefined}>{name}{note}</Link>)}</nav>; }
export function ApplicationTabs({ current }: { current: string }) { return <SectionTabs label="ใบสมัครและนัดสัมภาษณ์" current={current} tabs={[['/teacher/applications', 'ใบสมัคร'], ['/teacher/interviews', 'นัดสัมภาษณ์']]}/>; }
export function SchoolTabs({ current, verification }: { current: string; verification?: ReactNode }) { return <SectionTabs label="ข้อมูลและการยืนยันโรงเรียน" current={current} tabs={[['/school/profile', 'ข้อมูลโรงเรียน'], ['/school/verification', 'การยืนยัน', verification]]}/>; }
export function AdminJobTabs({ current }: { current: string }) { return <SectionTabs label="ประกาศงานและการจ้าง" current={current} tabs={[['/admin/jobs', 'ประกาศงาน'], ['/admin/hires', 'การจ้าง']]}/>; }
/** For a post of a government school, wherever a teacher reads, sends or follows an application. Other schools have nothing to say here. */
export const OfficialProcessNote = ({ schoolType }: { schoolType: string }) => schoolType === 'โรงเรียนรัฐบาล' && <div className="notice"><p>การสมัครผ่าน TeachMatch เป็นการแสดงความสนใจ คุณต้องทำตามขั้นตอนและช่องทางทางการของหน่วยงานเพิ่มเติม การสมัครนี้ไม่ทดแทนการสอบหรือการบรรจุ</p></div>;
export function EmptyState({ title = 'ยังไม่มีรายการ', description, href, label = 'เริ่มต้นเลย' }: {
    title?: string;
    description?: string;
    href?: string;
    label?: string;
}) { return <div className="empty-state"><div className="empty-icon"><Search size={30}/></div><h3>{title}</h3>{description && <p className="muted">{description}</p>}{href && <ButtonLink href={href}>{label}<ArrowRight size={16}/></ButtonLink>}</div>; }
export function StatCard({ label, value, icon, detail }: {
    label: string;
    value: number | string;
    icon?: ReactNode;
    detail?: string;
}) { return <div className="stat-card">{icon && <span className="stat-icon" aria-hidden="true">{icon}</span>}<strong>{value}</strong><span className="stat-label">{label}</span>{detail && <small className="muted">{detail}</small>}</div>; }
/** The text with the words a search matched marked. */
export function Highlight({ text, query }: {
    text: string;
    query?: string;
}) {
    if (!query?.trim())
        return text;
    return markedParts(text, query).map((part, index) => part.marked ? <mark key={index}>{part.text}</mark> : part.text);
}
type JobCardProps = {
    job: JobView;
    profile?: Profile | null;
    saved?: boolean;
    /** Who is signed in, if anyone. */
    viewer?: Role;
};
function JobTitle({ job, highlight }: { job: JobView; highlight?: string }) {
    return <h3 className="job-title"><Link href={`/jobs/${job.id}`} className="job-title-link"><Highlight text={job.title} query={highlight}/></Link></h3>;
}
function MatchScore({ profile, job }: { profile: Profile | null; job: JobView }) {
    const match = matchJob(profile, job);
    return match && <span className="match-score"><Sparkles size={15} aria-hidden="true"/>{match.score}% ตรงกับคุณ</span>;
}
function Closing({ job }: { job: JobView }) {
    return <span className={daysLeft(job.closes_at) <= 14 ? 'closing-soon' : 'muted'}>ปิดรับ{closingIn(job.closes_at)}</span>;
}
/** An opening as a folder in its subject's colour: the subject on the tab, the title on the cover, the rest on the page inside. */
export function JobCard({ job, profile = null, saved = false, viewer, highlight }: JobCardProps & { highlight?: string }) {
    const short = searchName(job.subject_name);
    const marked = (text: string) => Boolean(highlight) && markedParts(text, highlight!).some(part => part.marked);
    // The tab has room for the short name, unless a search found the job by the rest of it.
    const subject = marked(job.subject_name) && !marked(short) ? job.subject_name : short;
    return <article className="job-card" data-subject={job.subject_id}>
        <div className="job-card-head">
            <p className="job-card-tab"><SubjectIcon id={job.subject_id}/><span><Highlight text={subject} query={highlight}/></span></p>
            <SaveButton id={job.id} saved={saved} viewer={viewer}/>
        </div>
        <div className="job-card-cover">
            <JobTitle job={job} highlight={highlight}/>
            {profile && <MatchScore profile={profile} job={job}/>}
            <div className="job-card-page">
                <p className="job-salary">{job.salary_min === null ? 'เงินเดือนตามตกลง' : <>{payRange(job.salary_min, job.salary_max)} <small>บาท/เดือน</small></>}</p>
                <div className="job-tags">
                    <span><Highlight text={job.level} query={highlight}/></span>
                    {job.min_years === 0 && <span className="new-teacher-tag">รับครูจบใหม่</span>}
                </div>
                <p className="school-name"><span><Highlight text={job.school_name} query={highlight}/></span><Verified label={false}/></p>
                <p className="job-location"><MapPin size={15} aria-hidden="true"/><span><Highlight text={job.district} query={highlight}/>, <Highlight text={job.province} query={highlight}/></span></p>
                <p className="job-card-footer"><span>{job.job_type} {job.vacancies} อัตรา</span><Closing job={job}/></p>
            </div>
        </div>
    </article>;
}
/** An opening as the note pinned to a board. The list item around it, a `.note`, gives it its subject's paper. */
export function JobNote({ job, profile = null, saved = false, viewer, subject }: JobCardProps & {
    /** The subject as this board names it. */
    subject: string;
}) {
    return <article className="job-note">
        <p className="note-subject"><SubjectIcon id={job.subject_id}/>{subject}</p>
        <div className="job-note-top">
            <SchoolLogo school={job}/>
            <span className="school-name"><span>{job.school_name}</span><Verified label={false}/></span>
            <SaveButton id={job.id} saved={saved} viewer={viewer}/>
        </div>
        <JobTitle job={job}/>
        <p className="job-location"><MapPin size={15} aria-hidden="true"/><span>{job.district}, {job.province}</span></p>
        <p className="job-salary">{salary(job.salary_min, job.salary_max)}{job.salary_min !== null && <small> / เดือน</small>}</p>
        <div className="job-tags"><span>{job.job_type}</span>{job.min_years === 0 && <span className="new-teacher-tag">ยินดีรับครูจบใหม่</span>}</div>
        <div className="job-note-footer">
            {profile ? <MatchScore profile={profile} job={job}/> : <span className="muted"><BriefcaseBusiness size={15} aria-hidden="true"/>{job.vacancies} อัตรา</span>}
            <Closing job={job}/>
        </div>
    </article>;
}
export function SchoolCard({ school, count, subjects = [], highlight }: {
    school: School;
    count: number;
    /** Subjects of the open positions, shown as what the school is hiring for. */
    subjects?: readonly string[];
    highlight?: string;
}) {
    const shown = subjects.slice(0, 3);
    return <article className="school-card">
        <div className="school-card-head">
            <SchoolLogo school={school}/>
            <span className="school-card-type"><Highlight text={school.school_type} query={highlight}/></span>
        </div>
        <h3><Link href={`/schools/${school.id}`} className="school-card-link"><Highlight text={school.name} query={highlight}/></Link></h3>
        <div className="school-card-meta">
            <Verified/>
            <span><MapPin size={14} aria-hidden="true"/><span>{school.district && <><Highlight text={school.district} query={highlight}/>, </>}<Highlight text={school.province} query={highlight}/></span></span>
        </div>
        {school.about && <p className="school-card-about">{school.about}</p>}
        <div className="school-card-bottom">
            {count ? <div className="school-card-openings">
                <b>เปิดรับ {count} ตำแหน่ง</b>
                {shown.length > 0 && <ul aria-label="วิชาที่เปิดรับ">
                    {shown.map(subject => <li key={subject}>{subject}</li>)}
                    {subjects.length > shown.length && <li>อีก {subjects.length - shown.length} วิชา</li>}
                </ul>}
            </div> : <span className="school-card-closed">ยังไม่มีตำแหน่งเปิดรับ</span>}
        </div>
    </article>;
}
export function CheckItem({ children }: {
    children: ReactNode;
}) { return <div className="check-item"><Check size={16}/><span>{children}</span></div>; }
