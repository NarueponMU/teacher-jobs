import { requireUser } from '@/lib/session';
import { getSchoolMembership, getSchool, schoolJobs, schoolApplications } from '@/repositories';
import { schoolJourney } from '@/services/school-journey';
import { listInterviews } from '@/components/portal-widgets';
import { PageHeading } from '@/components/ui';
import { SetupNotice, SuspendedNotice } from '@/components/layouts';
import { Applicants, SchoolJourneyPanel } from '@/components/school-overview';

export default async function SchoolDashboard() {
    const user = await requireUser('SCHOOL', '/school');
    const member = await getSchoolMembership(user.id);
    if (!member)
        return <><PageHeading title="ยินดีต้อนรับสู่พื้นที่โรงเรียน"/><SetupNotice /></>;
    const school = await getSchool(member.school_id);
    if (!school?.active)
        return <SuspendedNotice reason={school?.suspended_for ?? ''}/>;
    const [jobs, applications, interviews] = await Promise.all([schoolJobs(school.id), schoolApplications(school.id), listInterviews(user)]);
    const canManage = member.role !== 'RECRUITER';
    const journey = schoolJourney({ school, canManage, jobs, applications, interviews });
    return <>
        <SchoolJourneyPanel name={school.name} journey={journey} canManage={canManage}/>
        <Applicants applications={applications} journey={journey} canManage={canManage}/>
    </>;
}
