import Link from 'next/link';
import { isJobOpen, isSchoolProfileComplete } from '@/services/rules';
import { BriefcaseBusiness, UsersRound, UserCheck, CalendarDays, Plus, ArrowRight } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getSchoolMembership, getSchool, schoolJobs, schoolApplications } from '@/repositories';
import { listInterviews, ApplicationTable } from '@/components/portal-widgets';
import { PageHeading, StatCard, ButtonLink, Badge } from '@/components/ui';
import { SetupNotice, ProfileFirstNotice } from '@/components/layouts';
import { date } from '@/lib/format';
import { verificationLabels } from '@/messages/th';
export default async function Dashboard() {
    const user = await requireUser('SCHOOL');
    const member = await getSchoolMembership(user.id);
    if (!member)
        return <><PageHeading title="ยินดีต้อนรับสู่พื้นที่โรงเรียน"/><SetupNotice /></>;
    const school = await getSchool(member.school_id);
    if (!school?.active)
        return <div className="notice error"><p>โรงเรียนถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ</p></div>;
    const [jobs, applications, interviews] = await Promise.all([schoolJobs(school.id), schoolApplications(school.id), listInterviews(user)]);
    const upcoming = interviews.filter(i => ['SCHEDULED', 'ACCEPTED'].includes(i.status) && new Date(i.starts_at) > new Date());
    const hired = applications.filter(a => a.status === 'HIRED').length;
    const groups = [['ใบสมัครทั้งหมด', applications.length], ['กำลังพิจารณา', applications.filter(a => ['UNDER_REVIEW', 'SHORTLISTED'].includes(a.status)).length], ['ขั้นตอนสัมภาษณ์', applications.filter(a => ['INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED'].includes(a.status)).length], ['เสนอการจ้าง', applications.filter(a => a.status === 'OFFERED').length], ['จ้างงานแล้ว', hired]] as const;
    return <><PageHeading title={school.name} description="ภาพรวมการรับสมัครและสิ่งที่ทีมของคุณต้องดำเนินการ" action={member.role !== 'RECRUITER' && <ButtonLink href="/school/jobs/new"><Plus size={16}/>สร้างประกาศงาน</ButtonLink>}/>{school.verification !== 'VERIFIED' && !isSchoolProfileComplete(school) && member.role !== 'RECRUITER' && <ProfileFirstNotice/>}{school.verification !== 'VERIFIED' && (isSchoolProfileComplete(school) || member.role === 'RECRUITER') && <div className="notice"><div><h3>สถานะโรงเรียน: {verificationLabels[school.verification]}</h3><p>คุณสามารถเตรียมฉบับร่างได้ และเผยแพร่ประกาศเมื่อโรงเรียนผ่านการยืนยัน</p><Link className="text-link" href="/school/verification">ตรวจสอบสถานะ<ArrowRight size={13}/></Link></div></div>}<div className="stats-grid"><StatCard label="ประกาศที่เปิดรับ" value={jobs.filter(j => isJobOpen(j, school.active, school.verification)).length} icon={<BriefcaseBusiness size={19}/>}/><StatCard label="ใบสมัครทั้งหมด" value={applications.length} icon={<UsersRound size={19}/>}/><StatCard label="ผ่านการคัดกรอง" value={applications.filter(a => a.status === 'SHORTLISTED').length} icon={<UserCheck size={19}/>}/><StatCard label="นัดสัมภาษณ์ถัดไป" value={upcoming.length} icon={<CalendarDays size={19}/>}/></div><div className="dashboard-grid" style={{ marginBottom: 25 }}><section className="panel"><div className="panel-heading"><h2>ภาพรวมกระบวนการคัดเลือก</h2><Badge>จ้างแล้ว {hired} คน</Badge></div>{groups.map(([label, count]) => <div className="funnel-row" key={label}><span>{label}</span><div><span style={{ width: (applications.length ? count / applications.length * 100 : 0) + '%' }}/></div><b>{count}</b></div>)}<p className="summary-note">จำนวนผู้สมัครในแต่ละสถานะปัจจุบัน</p></section><section className="panel"><div className="panel-heading"><h2>นัดสัมภาษณ์ที่กำลังจะถึง</h2></div>{upcoming.length ? upcoming.slice(0, 2).map(i => <div className="interview-mini" key={i.id} style={{ marginBottom: 12 }}><p>{date(i.starts_at, true)}</p><h3>{i.teacher_name}</h3><p>{i.job_title}</p><Link className="text-link" href={'/school/applicants/' + i.application_id}>เปิดใบสมัคร<ArrowRight size={12}/></Link></div>) : <p className="muted" style={{ fontSize: 12 }}>ยังไม่มีนัดที่กำลังจะถึง</p>}</section></div><div className="panel-heading"><h2>ใบสมัครล่าสุด</h2><Link className="text-link" href="/school/applicants">ดูทั้งหมด<ArrowRight size={13}/></Link></div><ApplicationTable applications={applications.slice(0, 5)} teacher={false}/></>;
}
