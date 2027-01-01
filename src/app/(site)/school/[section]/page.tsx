import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getSchool, getSchoolMembership, getNotifications } from '@/repositories';
import { SchoolForm } from '@/components/school-hall';
import { SchoolProfileSection, VerificationSection, SchoolJobsSection, SchoolApplicantsSection, SchoolCandidatesSection } from '@/components/school-sections';
import { NotificationsPage, InterviewList, listInterviews } from '@/components/portal-widgets';
import { SetupNotice, SuspendedNotice } from '@/components/layouts';
import { PageHeading } from '@/components/ui';
export default async function SchoolSection({ params, searchParams }: {
    params: Promise<{
        section: string;
    }>;
    searchParams: Promise<{
        job?: string;
        status?: string;
    }>;
}) {
    const { section } = await params;
    const filters = await searchParams, search = new URLSearchParams(filters).toString();
    const user = await requireUser('SCHOOL', `/school/${section}${search && '?' + search}`);
    if (section === 'notifications')
        return <NotificationsPage notifications={await getNotifications(user.id)}/>;
    const member = await getSchoolMembership(user.id);
    const school = member ? await getSchool(member.school_id) : null;
    if (!school || !member)
        return section === 'profile' ? <><PageHeading title="ข้อมูลโรงเรียน" description="คุณครูรู้จักโรงเรียนของคุณจากข้อมูลชุดนี้"/><SchoolForm school={null} owner={user.id}/></> : <SetupNotice />;
    if (!school.active)
        return <SuspendedNotice reason={school.suspended_for}/>;
    if (section === 'profile')
        return <SchoolProfileSection school={school} member={member}/>;
    if (section === 'verification')
        return <VerificationSection school={school} member={member}/>;
    if (section === 'jobs')
        return <SchoolJobsSection school={school} member={member}/>;
    if (section === 'applicants')
        return <SchoolApplicantsSection school={school} status={filters.status}/>;
    if (section === 'candidates')
        return <SchoolCandidatesSection user={user} school={school} member={member} jobId={filters.job}/>;
    if (section === 'interviews')
        return <><PageHeading title="นัดสัมภาษณ์" description="กำหนดการและการตอบกลับจากผู้สมัคร เวลาประเทศไทย"/><InterviewList interviews={await listInterviews(user)} teacher={false}/></>;
    notFound();
}
