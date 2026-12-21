import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getJob, getProfile, getFields, teacherApplications } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { PageHeading, ButtonLink } from '@/components/ui';
import { ApplicationForm } from '@/components/application-form';
import { applicationMissing, isJobOpen, validLicense, meetsDegree } from '@/services/rules';
export default async function Apply({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const user = await requireUser('TEACHER');
    const { id } = await params;
    const job = await getJob(id);
    if (!job)
        notFound();
    const applied = (await teacherApplications(user.id)).find(a => a.job_id === id);
    if (applied)
        redirect(`/teacher/applications/${applied.id}`);
    const profile = await getProfile(user.id);
    const missing = applicationMissing(profile);
    const licenseMissing = !!job.requires_license && profile && !validLicense(profile);
    if (profile && !meetsDegree(profile.degree, job.min_degree))
        missing.push('คุณวุฒิขั้นต่ำ ' + job.min_degree);
    const open = isJobOpen(job, job.school_active, job.verification);
    return <PublicLayout user={user}><div className="container" style={{ maxWidth: 850, paddingTop: 35, paddingBottom: 60 }}><PageHeading eyebrow="TAKE THE NEXT STEP" title="สมัครงาน" description={`${job.title} · ${job.school_name}`}/>{!open ? <div className="notice error"><p>ตำแหน่งนี้ปิดรับหรือหมดเขตแล้ว</p></div> : missing.length || licenseMissing ? <div className="panel"><h2>ตรวจสอบข้อมูลก่อนสมัคร</h2><p className="prose">{missing.length ? `กรุณากรอก${missing.join(', ')}ในโปรไฟล์ให้ครบ` : ''}{licenseMissing ? ' ตำแหน่งนี้ต้องมีใบอนุญาตประกอบวิชาชีพครูที่ยังไม่หมดอายุ' : ''}</p><ButtonLink href="/teacher/profile" className="small" variant="secondary">ไปที่โปรไฟล์</ButtonLink></div> : profile && <ApplicationForm job={job} user={user} profile={profile} fields={await getFields(job.form_version_id)}/>}</div></PublicLayout>;
}
