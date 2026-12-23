import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getSchool, getSchoolMembership, getNotifications } from '@/repositories';
import { SchoolForm } from '@/components/school-forms';
import { SchoolProfileSection, VerificationSection, SchoolJobsSection, SchoolApplicantsSection, SchoolCandidatesSection } from '@/components/school-sections';
import { NotificationsPage, InterviewList, listInterviews } from '@/components/portal-widgets';
import { SetupNotice } from '@/components/layouts';
import { PageHeading } from '@/components/ui';
export default async function SchoolSection({ params, searchParams }: {
    params: Promise<{
        section: string;
    }>;
    searchParams: Promise<{
        job?: string;
    }>;
}) {
    const { section } = await params;
    const user = await requireUser('SCHOOL');
    if (section === 'notifications')
        return <NotificationsPage notifications={await getNotifications(user.id)}/>;
    const member = await getSchoolMembership(user.id);
    const school = member ? await getSchool(member.school_id) : null;
    if (!school || !member)
        return section === 'profile' ? <><PageHeading title="สร้างโปรไฟล์โรงเรียน" description="เริ่มต้นจากข้อมูลที่คุณครูควรรู้จัก"/><SchoolForm school={null}/></> : <SetupNotice />;
    if (!school.active)
        return <div className="notice error"><p>โรงเรียนถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ</p></div>;
    if (section === 'profile')
        return <SchoolProfileSection school={school} member={member}/>;
    if (section === 'verification')
        return <VerificationSection school={school} member={member}/>;
    if (section === 'jobs')
        return <SchoolJobsSection school={school} member={member}/>;
    if (section === 'applicants')
        return <SchoolApplicantsSection school={school}/>;
    if (section === 'candidates')
        return <SchoolCandidatesSection user={user} school={school} jobId={(await searchParams).job}/>;
    if (section === 'interviews')
        return <><PageHeading title="นัดสัมภาษณ์" description="กำหนดการและการตอบกลับจากผู้สมัคร เวลาประเทศไทย"/><InterviewList interviews={await listInterviews(user)} teacher={false}/></>;
    notFound();
}
