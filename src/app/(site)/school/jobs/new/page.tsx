import { requireUser } from '@/lib/session';
import { getSchoolMembership, getSubjects } from '@/repositories';
import { requireMembership } from '@/services/organizations';
import { SetupNotice } from '@/components/layouts';
import { PageHeading } from '@/components/ui';
import { JobForm } from '@/components/job-form';
export default async function CreateJob() {
    const user = await requireUser('SCHOOL', '/school/jobs/new');
    const member = await getSchoolMembership(user.id);
    if (!member)
        return <SetupNotice />;
    await requireMembership(user, member.school_id, true);
    return <><PageHeading title="สร้างประกาศงาน" description="บอกเล่าโอกาสและคุณสมบัติที่โรงเรียนกำลังมองหา"/><JobForm schoolId={member.school_id} subjects={await getSubjects()}/></>;
}
