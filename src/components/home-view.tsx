import Link from 'next/link';
import { ArrowRight, Megaphone, SearchX } from 'lucide-react';
import { LivePreview, LiveSearchBar, LiveSearchProvider, SearchHandoff } from './live-search';
import { OpeningsBoard, SubjectIndex } from './openings-board';
import { ButtonLink, SchoolCard, SectionHeading } from './ui';
import type { JobView, School, Subject, Profile, Role } from '@/lib/types';
import { provinces } from '@/messages/th';
import { daysLeft, money } from '@/lib/format';
import { menuFor } from '@/lib/navigation';
import { openingsBySchool } from '@/lib/schools';

const steps = [
    { title: 'สร้างโปรไฟล์ครั้งเดียว', description: 'ระบุกลุ่มสาระ คุณวุฒิ ประสบการณ์ และจังหวัดที่อยากทำงาน' },
    { title: 'เลือกงานที่ตรงกับคุณ', description: 'ดูคะแนนความเหมาะสมพร้อมเหตุผล ว่าตรงหรือยังขาดอะไร' },
    { title: 'สมัครแล้วติดตามผล', description: 'ส่งใบสมัครได้หลายโรงเรียน เห็นสถานะและนัดสัมภาษณ์ในที่เดียว' },
];

/** What the homepage's own search asks for. */
export type HomeSearch = { q?: string; province?: string };

/** The newest openings, or the ones the search beside it finds, on the screen of a laptop whose lid opens when the page loads. */
function LatestJobsLaptop({ jobs, searching }: { jobs: JobView[]; searching: boolean }) {
    const latest = [...jobs].sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? '')).slice(0, 4);
    return <aside className="mb-stage" aria-labelledby="latest-jobs-title">
        <div className="mb-float">
            <div className="macbook">
                <div className="mb-lid">
                    <div className="mb-lid-back" aria-hidden="true"/>
                    <div className="mb-display">
                        <div className="mb-screen">
                            <LivePreview className="mb-app">
                                <div className="mb-titlebar" aria-hidden="true">
                                    <span className="mb-lights"><span/><span/><span/></span>
                                    <span>TeachMatch</span>
                                </div>
                                <div className="mb-app-head">
                                    <h2 id="latest-jobs-title">{searching ? 'งานที่พบ' : 'ประกาศรับสมัครล่าสุด'}</h2>
                                    <span>{jobs.length} ตำแหน่ง{searching ? '' : 'เปิดรับ'}</span>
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
                                </ul> : searching ? <div className="mb-empty">
                                    <span className="mb-empty-icon" aria-hidden="true"><SearchX size={22}/></span>
                                    <p>ไม่พบงานที่ตรงกับการค้นหา</p>
                                    <small>ลองใช้คำที่สั้นลง หรือเลือกจังหวัดอื่น</small>
                                </div> : <div className="mb-empty">
                                    <span className="mb-empty-icon" aria-hidden="true"><Megaphone size={22}/></span>
                                    <p>ยังไม่มีประกาศที่เปิดรับในตอนนี้</p>
                                    <small>ประกาศใหม่จากโรงเรียนที่ผ่านการยืนยันจะแสดงที่นี่</small>
                                </div>}
                                <Link href="/jobs?sort=latest" className="mb-more">ดูประกาศทั้งหมด<ArrowRight size={15} aria-hidden="true"/></Link>
                            </LivePreview>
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

export function HomeView({ jobs, found = jobs, search = {}, popular = [], schools, subjects, profile = null, saved = [], viewer }: {
    /** Everything open. */
    jobs: JobView[];
    /** The openings `search` matches. */
    found?: JobView[];
    search?: HomeSearch;
    /** Quick searches: the subjects with the most openings. */
    popular?: string[];
    schools: School[];
    subjects: Subject[];
    profile?: Profile | null;
    saved?: string[];
    /** Who is signed in, if anyone. */
    viewer?: Role;
}) {
    const openings = openingsBySchool(jobs);
    // With nothing open at all, a search has nothing to answer: the laptop keeps saying so.
    const searching = jobs.length > 0 && Boolean(search.q || search.province);
    return <>
        <LiveSearchProvider params={search}>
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
                    <LiveSearchBar action="/jobs" label="ค้นหางาน" queryLabel="คำค้น" placeholder="ตำแหน่ง กลุ่มสาระ หรือชื่อโรงเรียน"
                        provinces={provinces} popular={popular}>
                        <SearchHandoff found={found.length} total={jobs.length}/>
                    </LiveSearchBar>
                </div>
                <LatestJobsLaptop jobs={found} searching={searching}/>
            </div>
        </section>
        </LiveSearchProvider>

        <OpeningsBoard jobs={jobs} profile={profile} saved={saved} viewer={viewer}/>
        <SubjectIndex subjects={subjects} jobs={jobs}/>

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
                {viewer === 'TEACHER' && <ButtonLink href="/teacher/profile" variant="secondary">ไปที่โปรไฟล์ของฉัน</ButtonLink>}
                {!viewer && <ButtonLink href="/register">สร้างโปรไฟล์ครู</ButtonLink>}
            </div>
            <ol className="steps">
                {steps.map((step, index) => <li key={step.title}>
                    <span className="steps-marker" aria-hidden="true">{index + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                </li>)}
            </ol>
        </section>

        {(!viewer || viewer === 'SCHOOL') && <div className="container">
            <section className="recruit-banner">
                <div>
                    <h2>กำลังหาครูให้โรงเรียนของคุณ?</h2>
                    <p>ลงประกาศ คัดกรองผู้สมัคร และนัดสัมภาษณ์ได้ในที่เดียว</p>
                </div>
                {viewer ? <ButtonLink href={menuFor(viewer).home} variant="gold">{menuFor(viewer).homeLabel}</ButtonLink>
                    : <ButtonLink href="/for-schools" variant="gold">เริ่มต้นสำหรับโรงเรียน</ButtonLink>}
            </section>
        </div>}
    </>;
}
