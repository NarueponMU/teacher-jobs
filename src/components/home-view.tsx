import Link from 'next/link';
import { ArrowRight, Search, MapPin, ChevronDown, Megaphone, Calculator, Languages, FlaskConical, BookOpen, Palette, Monitor, Heart, Globe, Baby } from 'lucide-react';
import { ButtonLink, EmptyState, JobCard, SchoolCard, SectionHeading } from './ui';
import type { JobView, School, Subject, Profile } from '@/lib/types';
import { popularSearches, provinces } from '@/messages/th';
import { daysLeft, money } from '@/lib/format';
import { openingsBySchool } from '@/lib/schools';

const subjectIcons: Record<string, React.ReactNode> = {
    math: <Calculator size={20}/>, english: <Languages size={20}/>, science: <FlaskConical size={20}/>, thai: <BookOpen size={20}/>,
    art: <Palette size={20}/>, coding: <Monitor size={20}/>, health: <Heart size={20}/>, social: <Globe size={20}/>, early: <Baby size={20}/>,
};
const featuredSubjects = ['math', 'english', 'science', 'thai', 'coding', 'early', 'art', 'social'];
const shortSubjectNames: Record<string, string> = { 'วิทยาศาสตร์และเทคโนโลยี': 'วิทยาศาสตร์ฯ', 'สังคมศึกษา ศาสนา และวัฒนธรรม': 'สังคมศึกษาฯ' };
const quickFilters = [
    { href: '/jobs?experience=new', label: 'ยินดีรับครูจบใหม่' },
    { href: '/jobs?type=งานประจำ', label: 'งานประจำ' },
    { href: '/jobs?license=no', label: 'ยังไม่มีใบอนุญาตก็สมัครได้' },
    { href: '/jobs?sort=closing', label: 'ใกล้ปิดรับสมัคร' },
];
const steps = [
    { title: 'สร้างโปรไฟล์ครั้งเดียว', description: 'ระบุกลุ่มสาระ คุณวุฒิ ประสบการณ์ และจังหวัดที่อยากทำงาน' },
    { title: 'เลือกงานที่ตรงกับคุณ', description: 'ดูคะแนนความเหมาะสมพร้อมเหตุผล ว่าตรงหรือยังขาดอะไร' },
    { title: 'สมัครแล้วติดตามผล', description: 'ส่งใบสมัครได้หลายโรงเรียน เห็นสถานะและนัดสัมภาษณ์ในที่เดียว' },
];

/** The newest openings, shown on the screen of a laptop whose lid opens when the page loads. */
function LatestJobsLaptop({ jobs, total }: { jobs: JobView[]; total: number }) {
    const latest = [...jobs].sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? '')).slice(0, 4);
    return <aside className="mb-stage" aria-labelledby="latest-jobs-title">
        <div className="mb-float">
            <div className="macbook">
                <div className="mb-lid">
                    <div className="mb-lid-back" aria-hidden="true"/>
                    <div className="mb-display">
                        <div className="mb-screen">
                            <div className="mb-app">
                                <div className="mb-titlebar" aria-hidden="true">
                                    <span className="mb-lights"><span/><span/><span/></span>
                                    <span>TeachMatch</span>
                                </div>
                                <div className="mb-app-head">
                                    <h2 id="latest-jobs-title">ประกาศรับสมัครล่าสุด</h2>
                                    <span>{total} ตำแหน่งเปิดรับ</span>
                                </div>
                                {latest.length ? <ul className="mb-list">
                                    {latest.map((job, index) => {
                                        const remaining = daysLeft(job.closes_at);
                                        return <li key={job.id} style={{ '--i': index } as React.CSSProperties}>
                                            <Link href={`/jobs/${job.id}`}>
                                                <span className="mb-row-main">
                                                    <b>{job.title}</b>
                                                    <small>{job.school_name}, {job.province}</small>
                                                </span>
                                                <span className="mb-row-side">
                                                    <span className={remaining <= 14 ? 'is-soon' : undefined}>ปิดรับใน {remaining} วัน</span>
                                                    <small>{job.salary_min === null ? 'เงินเดือนตามตกลง' : `เริ่ม ${money(job.salary_min)} บาท`}</small>
                                                </span>
                                            </Link>
                                        </li>;
                                    })}
                                </ul> : <div className="mb-empty">
                                    <span className="mb-empty-icon" aria-hidden="true"><Megaphone size={22}/></span>
                                    <p>ยังไม่มีประกาศที่เปิดรับในตอนนี้</p>
                                    <small>ประกาศใหม่จากโรงเรียนที่ผ่านการยืนยันจะแสดงที่นี่</small>
                                </div>}
                                <Link href="/jobs?sort=latest" className="mb-more">ดูประกาศทั้งหมด<ArrowRight size={15} aria-hidden="true"/></Link>
                            </div>
                            <span className="mb-glare" aria-hidden="true"/>
                        </div>
                        <span className="mb-notch" aria-hidden="true"/>
                    </div>
                </div>
                <div className="mb-deck" aria-hidden="true"/>
                <div className="mb-front" aria-hidden="true"/>
            </div>
            <div className="mb-shadow" aria-hidden="true"/>
        </div>
    </aside>;
}

export function HomeView({ jobs, schools, subjects, profile = null, saved = [], loggedIn = false }: {
    jobs: JobView[];
    schools: School[];
    subjects: Subject[];
    profile?: Profile | null;
    saved?: string[];
    loggedIn?: boolean;
}) {
    const openings = openingsBySchool(jobs);
    return <>
        <section className="home-hero">
            <div className="container home-hero-inner">
                <div className="home-hero-copy">
                    <h1>
                        <span className="hero-line">หางานสอนที่ใช่</span>
                        <span className="hero-line">ในโรงเรียน<span className="nowrap hero-verified">ที่ตรวจสอบแล้ว<svg className="hero-chalk" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                            <path pathLength={1} d="M4 22 C50 17 112 25 164 20 S226 18 248 21 L264 28 L292 1"/>
                        </svg></span></span>
                    </h1>
                    <p>ค้นหาตามกลุ่มสาระและจังหวัด สมัครด้วยโปรไฟล์เดียว แล้วติดตามผลได้ทุกขั้นตอน</p>
                    <form action="/jobs" className="hero-search" role="search" aria-label="ค้นหางานครู">
                        <div className="hero-search-field">
                            <label htmlFor="home-q">คำค้น</label>
                            <div className="hero-search-input">
                                <Search size={18} aria-hidden="true"/>
                                <input id="home-q" name="q" type="search" placeholder="เช่น ครูคณิตศาสตร์" maxLength={150}/>
                            </div>
                        </div>
                        <div className="hero-search-field">
                            <label htmlFor="home-province">จังหวัด</label>
                            <div className="hero-search-input">
                                <MapPin size={18} aria-hidden="true"/>
                                <select id="home-province" name="province" defaultValue="">
                                    <option value="">ทุกจังหวัด</option>
                                    {provinces.map(p => <option key={p}>{p}</option>)}
                                </select>
                                <ChevronDown size={16} className="hero-search-chevron" aria-hidden="true"/>
                            </div>
                        </div>
                        <button className="btn" type="submit">ค้นหางาน</button>
                    </form>
                    <div className="hero-popular">
                        <span id="popular-label">ค้นหาบ่อย</span>
                        <ul aria-labelledby="popular-label">
                            {popularSearches.map(q => <li key={q}><Link href={'/jobs?q=' + encodeURIComponent(q)}>{q}</Link></li>)}
                        </ul>
                    </div>
                </div>
                <LatestJobsLaptop jobs={jobs} total={jobs.length}/>
            </div>
        </section>

        <section className="container content-section home-jobs">
            <SectionHeading title="ตำแหน่งงานที่เปิดรับ" description={`${jobs.length} ตำแหน่งจากโรงเรียนที่ผ่านการยืนยัน`}
                action={<Link href="/jobs" className="text-link">ดูงานทั้งหมด<ArrowRight size={16} aria-hidden="true"/></Link>}/>
            <nav aria-label="ทางลัดตัวกรองงาน">
                <ul className="quick-filters">
                    {quickFilters.map(f => <li key={f.href}><Link href={f.href}>{f.label}</Link></li>)}
                </ul>
            </nav>
            {jobs.length ? <div className="jobs-grid">
                {jobs.slice(0, 6).map(job => <JobCard key={job.id} job={job} profile={profile} saved={saved.includes(job.id)} loggedIn={loggedIn}/>)}
            </div> : <EmptyState title="ยังไม่มีประกาศที่เปิดรับสมัคร"/>}
        </section>

        <section className="container content-section home-subjects">
            <SectionHeading title="ค้นหาตามกลุ่มสาระ"/>
            <ul className="subject-index">
                {featuredSubjects.map((subjectId, index) => {
                    const subject = subjects.find(s => s.id === subjectId);
                    if (!subject)
                        return null;
                    const count = jobs.filter(j => j.subject_id === subjectId).length;
                    return <li key={subjectId} style={{ '--i': index } as React.CSSProperties}>
                        <Link href={'/jobs?subject=' + subjectId}>
                            <span className="subject-index-icon" aria-hidden="true">{subjectIcons[subjectId] ?? <BookOpen size={20}/>}</span>
                            <span className="subject-index-name">{shortSubjectNames[subject.name] ?? subject.name}</span>
                            <span className={count ? 'subject-index-count' : 'subject-index-count is-empty'}>{count ? `${count} ตำแหน่ง` : 'ยังไม่มีตำแหน่ง'}</span>
                        </Link>
                    </li>;
                })}
            </ul>
        </section>

        <section className="schools-section">
            <div className="container">
                <SectionHeading title="โรงเรียนที่ผ่านการยืนยัน" description="ทีมงานตรวจเอกสารของทุกโรงเรียนก่อนเปิดให้ลงประกาศ"
                    action={<Link href="/schools" className="text-link">ดูโรงเรียนทั้งหมด<ArrowRight size={16} aria-hidden="true"/></Link>}/>
                <div className="schools-grid">
                    {schools.slice(0, 3).map(school => <SchoolCard key={school.id} school={school} count={openings.get(school.id)?.count ?? 0} subjects={openings.get(school.id)?.subjects}/>)}
                </div>
            </div>
        </section>

        <section className="container content-section steps-section" aria-labelledby="steps-title">
            <div className="steps-intro">
                <h2 id="steps-title">สมัครงานใน 3 ขั้นตอน</h2>
                <p className="muted">ไม่ต้องกรอกข้อมูลซ้ำทุกครั้งที่สมัคร</p>
                {loggedIn
                    ? <ButtonLink href="/teacher/profile" variant="secondary">ไปที่โปรไฟล์ของฉัน</ButtonLink>
                    : <ButtonLink href="/register">สร้างโปรไฟล์ครู</ButtonLink>}
            </div>
            <ol className="steps">
                {steps.map((step, index) => <li key={step.title}>
                    <span className="steps-marker" aria-hidden="true">{index + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                </li>)}
            </ol>
        </section>

        <div className="container">
            <section className="recruit-banner">
                <div>
                    <h2>กำลังหาครูให้โรงเรียนของคุณ?</h2>
                    <p>ลงประกาศ คัดกรองผู้สมัคร และนัดสัมภาษณ์ได้ในที่เดียว</p>
                </div>
                <ButtonLink href="/for-schools" variant="gold">เริ่มต้นสำหรับโรงเรียน</ButtonLink>
            </section>
        </div>
    </>;
}
