import Link from 'next/link';
import { FileText, CalendarDays, Bookmark, Sparkles, ArrowRight } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getProfile, teacherApplications, getSavedIds, listJobs } from '@/repositories';
import { listInterviews } from '@/components/portal-widgets';
import { profileCompletion, profileSections } from '@/services/rules';
import { firstOpenPart, isPartDone, profileErrors, profileValues } from '@/lib/profile-form';
import { TeacherPortrait } from '@/components/paper-art';
import type { Profile } from '@/lib/types';
import { matchJob } from '@/services/matching';
import { PageHeading, StatCard, JobCard, Badge, EmptyState } from '@/components/ui';
import { applicationLabels } from '@/messages/th';
import { courtesyName, date } from '@/lib/format';

/** How far the profile is, as the picture its form builds, and the way to what comes next. */
function ProfileBanner({ profile }: { profile: Profile | null }) {
    const percent = profileCompletion(profile), done = profileSections(profile).filter(isPartDone).map(section => section.id);
    const missing = Object.keys(profileErrors(profileValues(profile))).length;
    const next = missing ? `อีก ${missing} ช่องก็สมัครงานได้` : 'คุณสมัครงานได้แล้ว เติมอีกนิดให้โรงเรียนรู้จักคุณมากขึ้น';
    return <section className="welcome-panel">
        <div><h2>{!percent ? 'เริ่มจากโปรไฟล์ของคุณ' : percent === 100 ? 'โปรไฟล์ของคุณครบแล้ว' : `โปรไฟล์ของคุณครบ ${percent}%`}</h2>
            <p>{percent === 100 ? 'ข้อมูลของคุณพร้อมแล้ว ลองค้นหาโรงเรียนที่ใช่กัน' : percent ? next : 'กรอกครั้งเดียว ใช้สมัครได้ทุกงาน'}</p>
            <Link href={percent === 100 ? '/teacher/profile' : `/teacher/profile?part=${firstOpenPart(profile)}`} className="btn btn-gold">{!percent ? 'เริ่มทำโปรไฟล์' : percent === 100 ? 'ดูโปรไฟล์ของฉัน' : 'เติมโปรไฟล์ให้สมบูรณ์'}<ArrowRight size={17}/></Link></div>
        <TeacherPortrait done={done} percent={percent} subject={profile?.subject_id ?? ''}/>
    </section>;
}
export default async function TeacherDashboard() { const user = await requireUser('TEACHER'); const [profile, applications, saved, jobs, interviews] = await Promise.all([getProfile(user.id), teacherApplications(user.id), getSavedIds(user.id), listJobs(), listInterviews(user)]); const recommended = jobs.sort((a, b) => (matchJob(profile, b)?.score || 0) - (matchJob(profile, a)?.score || 0)); const upcoming = interviews.filter(i => ['SCHEDULED', 'ACCEPTED', 'RESCHEDULE_REQUESTED'].includes(i.status) && new Date(i.starts_at) > new Date()); return <><PageHeading title={`สวัสดี ${courtesyName(user.name)}`} description="โอกาสใหม่และความคืบหน้าของคุณ อยู่ที่นี่"/><ProfileBanner profile={profile}/><div className="stats-grid"><StatCard label="ใบสมัครที่กำลังพิจารณา" value={applications.filter(a => !['REJECTED', 'WITHDRAWN', 'OFFER_DECLINED', 'HIRED'].includes(a.status)).length} icon={<FileText size={19}/>} detail="ติดตามทุกขั้นตอนการสมัคร"/><StatCard label="นัดสัมภาษณ์ที่กำลังจะถึง" value={upcoming.length} icon={<CalendarDays size={19}/>} detail="เตรียมพร้อมสำหรับโอกาสใหม่"/><StatCard label="งานที่บันทึกไว้" value={saved.length} icon={<Bookmark size={19}/>} detail="กลับมาเลือกงานที่สนใจ"/><StatCard label="งานเปิดรับในระบบ" value={jobs.length} icon={<Sparkles size={19}/>} detail="เฉพาะโรงเรียนผ่านการยืนยัน"/></div><div className="section-heading"><div><h2>งานที่ตรงกับคุณ</h2></div><Link className="text-link" href="/jobs?sort=recommended">ดูทั้งหมด<ArrowRight size={14}/></Link></div>{recommended.length ? <div className="jobs-grid">{recommended.slice(0, 2).map(job => <JobCard key={job.id} job={job} profile={profile} loggedIn saved={saved.includes(job.id)}/>)}</div> : <EmptyState title="ยังไม่มีงานเปิดรับ"/>}<div className="dashboard-grid"><section className="panel"><div className="panel-heading"><h2>ใบสมัครล่าสุดของคุณ</h2><Link href="/teacher/applications" className="text-link">ดูทั้งหมด<ArrowRight size={13}/></Link></div>{applications.length ? applications.slice(0, 4).map(a => <Link className="application-mini" key={a.id} href={`/teacher/applications/${a.id}`}><div><h3>{a.job_title}</h3><p>{a.school_name}</p></div><Badge tone="cream">{applicationLabels[a.status]}</Badge></Link>) : <p className="muted" style={{ fontSize: 12 }}>ยังไม่มีใบสมัคร เริ่มจากค้นหางานที่คุณสนใจ</p>}</section><section className="panel"><div className="panel-heading"><h2>นัดสัมภาษณ์ถัดไป</h2><CalendarDays size={18} color="#9caa89"/></div>{upcoming.length ? upcoming.slice(0, 2).map(i => <div className="interview-mini" key={i.id} style={{ marginBottom: 12 }}><p>{date(i.starts_at, true)}</p><h3>{i.job_title}</h3><p>{i.school_name}</p><Link className="text-link" href={`/teacher/applications/${i.application_id}`}>ดูรายละเอียดนัด<ArrowRight size={12}/></Link></div>) : <p className="muted" style={{ fontSize: 12 }}>ยังไม่มีนัดที่กำลังจะถึง</p>}<p className="summary-note">วันและเวลาแสดงตามเขตเวลาประเทศไทย</p></section></div></>; }
