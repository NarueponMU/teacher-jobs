import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin, CalendarDays, Clock, UsersRound, GraduationCap, BriefcaseBusiness, ShieldCheck, ChevronRight } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { getJob, getProfile, getSchool, getSchoolMembership, getSavedIds, teacherApplications } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { SchoolLogo, Verified, Badge, ButtonLink, OfficialProcessNote } from '@/components/ui';
import { MatchPanel } from '@/components/match-panel';
import { ActionButton } from '@/components/actions';
import { isHeld, isJobOpen, isJobPublic } from '@/services/rules';
import { salary, date } from '@/lib/format';
import { heldLabel, jobLabels } from '@/messages/th';
export async function generateMetadata({ params }: {
    params: Promise<{
        id: string;
    }>;
}): Promise<Metadata> {
    const job = await getJob((await params).id);
    // Mirror the page's visibility rule so draft or unverified postings never leak a title.
    return { title: job && isJobPublic(job) ? `${job.title} – ${job.school_name}` : 'ตำแหน่งงาน' };
}
export default async function JobDetail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const { id } = await params;
    const user = await currentUser();
    const job = await getJob(id);
    if (!job)
        notFound();
    const member = user?.role === 'SCHOOL' ? await getSchoolMembership(user.id, job.school_id) : null;
    // An administrator goes on reading what they took off the site, to decide about it.
    if (!member && !isJobPublic(job) && !(user?.role === 'ADMIN' && job.admin_hold))
        notFound();
    const [school, profile, saved, applications] = await Promise.all([getSchool(job.school_id), user?.role === 'TEACHER' ? getProfile(user.id) : null, user?.role === 'TEACHER' ? getSavedIds(user.id) : [] as string[], user?.role === 'TEACHER' ? teacherApplications(user.id) : []]);
    const applied = applications.find(a => a.job_id === job.id);
    const open = isJobOpen(job, job.school_active, job.verification);
    // Its own school also reads a post that others cannot, and has to see that they cannot.
    const state = open ? 'เปิดรับสมัคร' : new Date(job.closes_at) <= new Date() ? 'หมดเขต' : isHeld(job) ? heldLabel : job.status !== 'PUBLISHED' ? jobLabels[job.status] || 'ปิดรับสมัคร' : isJobPublic(job) ? 'ยังไม่เปิดรับ' : 'ยังไม่แสดงต่อสาธารณะ';
    return <PublicLayout><div className="container"><div className="breadcrumb"><Link href="/jobs">ค้นหางาน</Link><ChevronRight size={12}/><span>{job.title}</span></div><div className="detail-grid job-detail-grid"><section className="panel job-detail-intro"><div className="detail-head"><SchoolLogo school={job} size="large"/><div><Badge tone={open ? 'green' : 'gray'}>{state}</Badge><h1>{job.title}</h1><p><Link href={`/schools/${job.school_id}`}>{job.school_name}</Link>{job.verification === 'VERIFIED' && <Verified />}</p></div></div></section><aside className="job-detail-aside" aria-label="การสมัครและความเหมาะสมของตำแหน่ง"><section className="panel apply-panel"><p>ค่าตอบแทนต่อเดือน</p><div className="salary-large">{salary(job.salary_min, job.salary_max)}</div><div className="info-divider"/><p className="application-deadline"><CalendarDays size={16}/>ปิดรับ {date(job.closes_at, true)}</p>{applied ? <ButtonLink href={`/teacher/applications/${applied.id}`}>ดูใบสมัครของคุณ<ArrowRight size={15}/></ButtonLink> : open ? user?.role === 'SCHOOL' || user?.role === 'ADMIN' ? <p className="help-text">เข้าสู่ระบบด้วยบัญชีคุณครูเพื่อสมัครงาน</p> : <ButtonLink href={user ? `/jobs/${id}/apply` : '/login?next=' + encodeURIComponent(`/jobs/${id}/apply`)}>สมัครตำแหน่งนี้<ArrowRight size={16}/></ButtonLink> : <div className="notice" style={{ margin: '15px 0 0', padding: 12 }}><p>ตำแหน่งนี้ยังไม่เปิดรับ หรือปิดรับสมัครแล้ว</p></div>}{user?.role === 'TEACHER' && <ActionButton endpoint="saved" data={{ id }} variant="secondary" className="full">{saved.includes(id) ? 'เลิกบันทึกงาน' : 'บันทึกงานไว้ก่อน'}</ActionButton>}<p className="help-text" style={{ marginTop: 13 }}>ใช้ข้อมูลจากโปรไฟล์ ไม่ต้องกรอกซ้ำ<br />โรงเรียนจะเห็นข้อมูลหลังคุณยืนยันส่งใบสมัคร</p></section><MatchPanel profile={profile} job={job}/></aside><div className="detail-main job-detail-content"><section className="panel job-facts-panel"><h2>ข้อมูลสำคัญของตำแหน่ง</h2><div className="detail-facts"><div><MapPin size={19}/><span><small>สถานที่ทำงาน</small>{job.district}, {job.province}</span></div><div><BriefcaseBusiness size={19}/><span><small>ประเภทงาน</small>{job.job_type}</span></div><div><GraduationCap size={19}/><span><small>ระดับชั้น / กลุ่มสาระ</small>{job.level}<br />{job.subject_name}</span></div><div><UsersRound size={19}/><span><small>อัตราที่เปิดรับ</small>{job.vacancies} อัตรา</span></div><div><Clock size={19}/><span><small>ประสบการณ์ขั้นต่ำ</small>{job.min_years === 0 ? 'ยินดีรับครูจบใหม่' : job.min_years + ' ปี'}</span></div><div><ShieldCheck size={19}/><span><small>ใบอนุญาตประกอบวิชาชีพ</small>{job.requires_license ? 'ต้องมีใบอนุญาตที่ยังไม่หมดอายุ' : 'เปิดรับผู้ยังไม่มีใบอนุญาต'}</span></div></div></section><section className="panel"><h2>เกี่ยวกับตำแหน่งนี้</h2><div className="prose">{job.description}</div></section><section className="panel"><h2>คุณสมบัติที่เรามองหา</h2><p className="help-text" style={{ marginBottom: 12 }}>คุณวุฒิขั้นต่ำ: {job.min_degree}</p><div className="prose">{job.requirements}</div></section>{school && <section className="panel"><h2>สวัสดิการและการดูแลคุณครู</h2><div className="prose">{school.benefits || 'ติดต่อโรงเรียนเพื่อสอบถามเพิ่มเติม'}</div><div className="info-divider"/><h3>รู้จัก {school.name}</h3><p className="prose">{school.about}</p><Link className="text-link" style={{ marginTop: 18 }} href={`/schools/${school.id}`}>ดูข้อมูลโรงเรียน<ArrowRight size={15}/></Link></section>}<OfficialProcessNote schoolType={job.school_type}/></div></div></div></PublicLayout>;
}
