import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getProfile, getSavedIds, listJobs, getNotifications } from '@/repositories';
import { PageHeading, JobCard, EmptyState } from '@/components/ui';
import { InterviewList, NotificationsPage, listInterviews } from '@/components/portal-widgets';
import { matchJob } from '@/services/matching';
export default async function Section({ params }: {
    params: Promise<{
        section: string;
    }>;
}) {
    const { section } = await params;
    const user = await requireUser('TEACHER');
    if (section === 'notifications')
        return <NotificationsPage notifications={await getNotifications(user.id)}/>;
    if (section === 'interviews')
        return <><PageHeading eyebrow="PREPARE FOR YOUR NEXT STEP" title="นัดสัมภาษณ์" description="ทุกนัดหมายแสดงตามเวลาประเทศไทย"/><InterviewList interviews={await listInterviews(user)}/></>;
    if (!['recommended', 'saved'].includes(section))
        notFound();
    const [jobs, profile, saved] = await Promise.all([listJobs(section === 'saved' ? { savedBy: user.id } : {}), getProfile(user.id), getSavedIds(user.id)]);
    if (section === 'recommended')
        jobs.sort((a, b) => (matchJob(profile, b)?.score ?? 0) - (matchJob(profile, a)?.score ?? 0));
    return <><PageHeading eyebrow={section === 'saved' ? 'YOUR SHORTLIST' : 'MATCHED WITH YOUR POTENTIAL'} title={section === 'saved' ? 'งานที่บันทึกไว้' : 'งานที่เหมาะกับฉัน'} description={section === 'saved' ? 'กลับมาสำรวจงานที่คุณสนใจ เฉพาะงานที่ยังเปิดรับ' : 'คะแนนความสอดคล้องจากกลุ่มสาระ คุณวุฒิ พื้นที่ ประสบการณ์ และความต้องการของคุณ'}/>{!profile?.subject_id && section === 'recommended' && <div className="notice"><p>กรอกกลุ่มสาระและประวัติในโปรไฟล์ เพื่อให้คะแนนสะท้อนความเหมาะสมได้มากขึ้น</p></div>}{jobs.length ? <div className="jobs-grid">{jobs.map(job => <JobCard key={job.id} job={job} profile={profile} loggedIn saved={saved.includes(job.id)}/>)}</div> : <EmptyState title={section === 'saved' ? 'ยังไม่มีงานที่บันทึกและเปิดรับ' : 'ยังไม่มีงานเปิดรับ'} description="สำรวจตำแหน่งงาน แล้วกดสัญลักษณ์บันทึกเพื่อเก็บไว้ดูภายหลัง" href="/jobs" label="ค้นหางาน"/>}</>;
}
