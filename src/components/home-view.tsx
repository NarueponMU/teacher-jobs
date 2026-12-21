import Link from 'next/link';
import { ArrowRight, Search, MapPin, ShieldCheck, Check, Calculator, Languages, FlaskConical, BookOpen, Palette, Monitor, Heart, Globe, ChevronRight } from 'lucide-react';
import { ButtonLink, EmptyState, JobCard, SchoolCard, SectionHeading } from './ui';
import { CampusArt } from './campus-art';
import type { JobView, School, Subject, Profile } from '@/lib/types';
import { provinces } from '@/messages/th';
export function HomeView({ jobs, schools, subjects, profile = null, saved = [], loggedIn = false }: {
    jobs: JobView[];
    schools: School[];
    subjects: Subject[];
    profile?: Profile | null;
    saved?: string[];
    loggedIn?: boolean;
}) {
    const icons: Record<string, React.ReactNode> = { math: <Calculator size={21}/>, english: <Languages size={21}/>, science: <FlaskConical size={21}/>, thai: <BookOpen size={21}/>, art: <Palette size={21}/>, coding: <Monitor size={21}/>, health: <Heart size={21}/>, social: <Globe size={21}/> };
    const featured = ['math', 'english', 'science', 'thai', 'coding', 'early', 'art', 'social'];
    return <><section className="hero"><div className="container hero-inner"><div className="hero-copy"><div className="hero-eyebrow">แพลตฟอร์มหางานครูทั่วไทย</div><h1>โรงเรียนที่ใช่<br />เริ่มที่<span className="gold">งานสอนที่คุณรัก</span></h1><p>ค้นหาตำแหน่งงานตามกลุ่มสาระและจังหวัด สมัครด้วยโปรไฟล์เดียว และติดตามผลได้ใน TeachMatch</p><div className="hero-note"><span><Check size={13}/>สมัครได้หลายงาน</span><span><ShieldCheck size={13}/>โรงเรียนผ่านการยืนยัน</span></div></div><CampusArt /></div></section>
 <div className="container search-area"><form action="/jobs" className="search-box" role="search" aria-label="ค้นหางานครู"><div className="search-field"><Search size={22}/><div className="field-wrap"><label htmlFor="home-q">งานที่คุณกำลังมองหา</label><input id="home-q" name="q" placeholder="ตำแหน่งงาน กลุ่มสาระ หรือชื่อโรงเรียน" maxLength={150}/></div></div><div className="search-divider"/><div className="search-field"><MapPin size={22}/><div className="field-wrap"><label htmlFor="home-province">พื้นที่ที่อยากทำงาน</label><select id="home-province" name="province" defaultValue=""><option value="">ทุกจังหวัด</option>{provinces.map(p => <option key={p}>{p}</option>)}</select></div></div><button className="btn" type="submit"><Search size={17}/>ค้นหางานครู</button></form><div className="popular-search"><span>คำค้นแนะนำ</span>{['ครูคณิตศาสตร์', 'ครูภาษาอังกฤษ', 'ครูปฐมวัย', 'ครูคอมพิวเตอร์'].map(q => <Link key={q} href={'/jobs?q=' + encodeURIComponent(q)}>{q}</Link>)}</div></div>
 <section className="container content-section"><SectionHeading title="ตำแหน่งงานที่เปิดรับ" description={`${jobs.length} ตำแหน่งจากโรงเรียนที่ผ่านการยืนยัน`} action={<Link href="/jobs" className="text-link">ดูงานทั้งหมด<ArrowRight size={16}/></Link>}/><nav className="subject-tabs" aria-label="ค้นหางานตามหมวดหมู่"><Link href="/jobs">ตำแหน่งงานทั้งหมด</Link><Link href="/jobs?experience=new">ยินดีรับครูจบใหม่</Link><Link href="/jobs?type=งานประจำ">งานประจำ</Link><Link href="/jobs?subject=english">ครูภาษาอังกฤษ</Link><Link href="/jobs?subject=coding">ครูคอมพิวเตอร์</Link></nav>{jobs.length ? <div className="jobs-grid">{jobs.slice(0, 6).map(job => <JobCard key={job.id} job={job} profile={profile} saved={saved.includes(job.id)} loggedIn={loggedIn}/>)}</div> : <EmptyState title="ยังไม่มีประกาศที่เปิดรับสมัคร"/>}</section>
 <section className="container content-section subject-section"><SectionHeading title="ค้นหาตามกลุ่มสาระ"/><div className="subjects-grid">{featured.map(subjectId => {
            const subject = subjects.find(s => s.id === subjectId);
            if (!subject)
                return null;
            return <Link href={'/jobs?subject=' + subjectId} key={subjectId} className="subject-card"><span className="subject-icon">{icons[subjectId] ?? <BookOpen size={21}/>}</span><div><h3>{subject.name === 'วิทยาศาสตร์และเทคโนโลยี' ? 'วิทยาศาสตร์ฯ' : subject.name === 'สังคมศึกษา ศาสนา และวัฒนธรรม' ? 'สังคมศึกษาฯ' : subject.name}</h3><p>{jobs.filter(j => j.subject_id === subjectId).length} ตำแหน่งงาน</p></div><ChevronRight size={15}/></Link>;
        })}</div></section>
 <section className="schools-section"><div className="container"><SectionHeading title="โรงเรียนที่ผ่านการยืนยัน" action={<Link href="/schools" className="text-link">ดูโรงเรียนทั้งหมด<ArrowRight size={16}/></Link>}/><div className="schools-grid">{schools.slice(0, 3).map(school => <SchoolCard key={school.id} school={school} count={jobs.filter(j => j.school_id === school.id).length}/>)}</div></div></section>
 <section className="container how-section"><SectionHeading title="เริ่มสมัครงานอย่างไร"/><ol className="how-grid">{[['01', 'บอกเล่าความเป็นคุณ', 'สร้างโปรไฟล์ ระบุความถนัด ประสบการณ์ และพื้นที่ที่คุณอยากทำงาน'], ['02', 'ค้นหาโอกาสที่เหมาะสม', 'สำรวจงานพร้อมคะแนนจับคู่และเหตุผล เพื่อช่วยเลือกงานที่ตรงกับคุณ'], ['03', 'สมัคร แล้วติดตามได้ทุกขั้นตอน', 'ใช้โปรไฟล์เดียวสมัครหลายโรงเรียน พร้อมติดตามผลและนัดสัมภาษณ์']].map(([step, title, description]) => <li className="how-card" key={step}><span aria-hidden="true" className="step-number">{Number(step)}</span><h3>{title}</h3><p>{description}</p></li>)}</ol></section>
 <div className="container"><section className="recruit-banner"><div><h2>รับสมัครคุณครูให้โรงเรียนของคุณ</h2><p>ประกาศงาน ค้นหาครู และจัดการผู้สมัครในพื้นที่เดียว</p></div><ButtonLink href="/for-schools" variant="gold">เริ่มต้นสำหรับโรงเรียน<ArrowRight size={16}/></ButtonLink></section></div></>;
}
