import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getProfile, listJobs, getNotifications } from '@/repositories';
import { PageHeading, JobCard, EmptyState, ApplicationTabs } from '@/components/ui';
import { InterviewList, NotificationsPage, listInterviews } from '@/components/portal-widgets';
export default async function Section({ params }: {
    params: Promise<{
        section: string;
    }>;
}) {
    const { section } = await params;
    const user = await requireUser('TEACHER', `/teacher/${section}`);
    if (section === 'notifications')
        return <NotificationsPage notifications={await getNotifications(user.id)}/>;
    if (section === 'interviews')
        return <><PageHeading title="นัดสัมภาษณ์" description="ทุกนัดหมายแสดงตามเวลาประเทศไทย"/><ApplicationTabs current="/teacher/interviews"/><InterviewList interviews={await listInterviews(user)}/></>;
    if (section !== 'saved')
        notFound();
    const [jobs, profile] = await Promise.all([listJobs({ savedBy: user.id }), getProfile(user.id)]);
    return <><PageHeading title="งานที่บันทึกไว้" description="กลับมาสำรวจงานที่คุณสนใจ เฉพาะงานที่ยังเปิดรับ"/>{jobs.length ? <div className="jobs-grid">{jobs.map(job => <JobCard key={job.id} job={job} profile={profile} viewer="TEACHER" saved/>)}</div> : <EmptyState title="ยังไม่มีงานที่บันทึกและเปิดรับ" description="สำรวจตำแหน่งงาน แล้วกดสัญลักษณ์บันทึกเพื่อเก็บไว้ดูภายหลัง" href="/jobs" label="ค้นหางาน"/>}</>;
}
