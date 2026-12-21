import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { getJob, getFields, getSubjects } from '@/repositories';
import { requireMembership } from '@/services/organizations';
import { JobForm } from '@/components/job-form';
import { PageHeading } from '@/components/ui';
export default async function EditJob({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const user = await requireUser('SCHOOL');
    const job = await getJob((await params).id);
    if (!job)
        notFound();
    await requireMembership(user, job.school_id, true);
    if (job.status !== 'DRAFT')
        return <div className="notice"><p>ประกาศที่เผยแพร่แล้วไม่สามารถแก้ไขคุณสมบัติได้ กรุณาสร้างประกาศใหม่</p></div>;
    return <><PageHeading title="แก้ไขฉบับร่าง" description={job.title}/><JobForm schoolId={job.school_id} job={job} subjects={await getSubjects()} initialFields={await getFields(job.form_version_id)}/></>;
}
