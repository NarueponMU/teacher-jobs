import { requireUser } from '@/lib/session';
import { getDocument, getJob, getProfile, getSubjects, listJobs } from '@/repositories';
import { isJobOpen } from '@/services/rules';
import { commonSkills } from '@/lib/profile-form';
import { localDateTime } from '@/lib/format';
import { ProfileForm } from '@/components/profile-form';
import type { ReturnTo } from '@/components/profile-form';
import { PageHeading } from '@/components/ui';

/** The job in `next`, when that is the application form of a job that still takes applications. */
async function jobToReturnTo(next: string | string[] | undefined): Promise<ReturnTo | undefined> {
    const id = typeof next === 'string' && /^\/jobs\/([\w-]+)\/apply$/.exec(next)?.[1];
    const job = id ? await getJob(id) : null;
    return job && isJobOpen(job, job.school_active, job.verification)
        ? { href: `/jobs/${job.id}/apply`, title: job.title, school: job.school_name, min_degree: job.min_degree, requires_license: job.requires_license } : undefined;
}
export default async function Profile({ searchParams }: { searchParams: Promise<{ next?: string | string[]; part?: string }> }) {
    const { next, part } = await searchParams;
    const search = new URLSearchParams({ ...(part && { part }), ...(typeof next === 'string' && { next }) }).toString();
    const user = await requireUser('TEACHER', `/teacher/profile${search && '?' + search}`);
    const [profile, subjects, jobs, returnTo] = await Promise.all([getProfile(user.id), getSubjects(), listJobs(), jobToReturnTo(next)]);
    const resume = profile?.resume_id ? await getDocument(profile.resume_id) : null;
    return <>
        <PageHeading title="โปรไฟล์ของฉัน" description={returnTo ? `เตรียมข้อมูลเพื่อสมัครงาน ${returnTo.title} ที่${returnTo.school}` : 'กรอกครั้งเดียว ใช้สมัครได้ทุกงาน'}/>
        <ProfileForm user={{ id: user.id, name: user.name, email: user.email }} profile={profile} subjects={subjects} skills={commonSkills(jobs, 8)} resumeName={resume?.name} today={localDateTime(new Date().toISOString()).slice(0, 10)} returnTo={returnTo}/>
    </>;
}
