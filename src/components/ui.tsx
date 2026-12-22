import Link from 'next/link';
import { ArrowRight, Check, GraduationCap, MapPin, ShieldCheck, BriefcaseBusiness, ArrowUpRight, Sparkles, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import type { JobView, School, Profile } from '@/lib/types';
import { salary, daysLeft } from '@/lib/format';
import { matchJob } from '@/services/matching';
import { SaveButton } from './actions';
export function Brand({ inverse = false }: {
    inverse?: boolean;
}) { return <Link href="/" className={`brand ${inverse ? 'inverse' : ''}`} aria-label="TeachMatch หน้าหลัก"><span className="brand-mark"><GraduationCap size={25}/></span><span>Teach<span className="brand-light">Match</span><small>พื้นที่ของครูและโอกาสใหม่</small></span></Link>; }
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
    school: Pick<School, 'initials' | 'color'>;
    size?: string;
}) { return <div className={`school-logo logo-${school.color} ${size}`} aria-hidden="true"><b>{school.initials}</b></div>; }
export function Verified({ label = true }: {
    label?: boolean;
}) { return <span className="verified" title="โรงเรียนผ่านการตรวจสอบข้อมูล"><ShieldCheck size={14}/>{label ? 'ยืนยันโรงเรียนแล้ว' : <span className="sr-only">ยืนยันโรงเรียนแล้ว</span>}</span>; }
export function SectionHeading({ eyebrow, title, description, action }: {
    eyebrow?: string;
    title: string;
    description?: string;
    action?: ReactNode;
}) { return <div className="section-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{description && <p className="muted">{description}</p>}</div>{action}</div>; }
export function PageHeading({ eyebrow, title, description, action }: {
    eyebrow?: string;
    title: string;
    description?: string;
    action?: ReactNode;
}) { return <div className="page-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>{action}</div>; }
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
/** Marks every case-insensitive occurrence of `query` in `text`, the same match the job search runs. */
export function Highlight({ text, query }: {
    text: string;
    query?: string;
}) {
    const needle = query?.trim().toLowerCase();
    if (!needle)
        return text;
    const haystack = text.toLowerCase();
    const parts: ReactNode[] = [];
    let start = 0;
    for (let found = haystack.indexOf(needle); found !== -1; found = haystack.indexOf(needle, start)) {
        if (found > start)
            parts.push(text.slice(start, found));
        parts.push(<mark key={found}>{text.slice(found, found + needle.length)}</mark>);
        start = found + needle.length;
    }
    if (start < text.length)
        parts.push(text.slice(start));
    return parts;
}
export function JobCard({ job, profile = null, saved = false, loggedIn = false, highlight }: {
    job: JobView;
    profile?: Profile | null;
    saved?: boolean;
    loggedIn?: boolean;
    highlight?: string;
}) {
    const match = matchJob(profile, job);
    const remaining = daysLeft(job.closes_at);
    const pay = salary(job.salary_min, job.salary_max);
    return <article className="job-card">
        <div className="job-card-top">
            <SchoolLogo school={job}/>
            <span className="school-name"><span><Highlight text={job.school_name} query={highlight}/></span><Verified label={false}/></span>
            <SaveButton id={job.id} saved={saved} loggedIn={loggedIn}/>
        </div>
        <h3 className="job-title"><Link href={`/jobs/${job.id}`} className="job-title-link"><Highlight text={job.title} query={highlight}/></Link></h3>
        <p className="job-location"><MapPin size={15} aria-hidden="true"/>{job.district}, {job.province}</p>
        <p className="job-salary">{pay}{job.salary_min !== null && <small> / เดือน</small>}</p>
        <div className="job-tags"><span>{job.job_type}</span><span><Highlight text={job.subject_name} query={highlight}/></span>
            {job.min_years === 0 && <span className="new-teacher-tag">ยินดีรับครูจบใหม่</span>}
        </div>
        <div className="job-card-footer">
            {match ? <span className="match-score"><Sparkles size={15}/>{match.score}% ตรงกับคุณ</span> : <span className="muted"><BriefcaseBusiness size={15}/>{job.vacancies} อัตรา</span>}
            <span className={remaining <= 14 ? 'closing-soon' : 'muted'}>{remaining === 0 ? 'ปิดรับวันนี้' : `ปิดรับใน ${remaining} วัน`}</span>
        </div>
    </article>;
}
export function SchoolCard({ school, count }: {
    school: School;
    count: number;
}) { return <Link href={`/schools/${school.id}`} className="school-card"><div className="school-card-head"><SchoolLogo school={school}/><ArrowUpRight size={20}/></div><h3>{school.name}</h3><Verified /><p className="muted"><MapPin size={14}/>{school.province}</p><div className="school-card-bottom"><span>{school.school_type}</span><b>{count} ตำแหน่งงาน</b></div></Link>; }
export function CheckItem({ children }: {
    children: ReactNode;
}) { return <div className="check-item"><Check size={16}/><span>{children}</span></div>; }
