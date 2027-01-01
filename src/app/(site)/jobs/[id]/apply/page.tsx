import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getDocument, getFields, getJob, getProfile, teacherApplications } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { ButtonLink, OfficialProcessNote, PageHeading } from '@/components/ui';
import { ApplicationForm } from '@/components/application-form';
import { LetterArt } from '@/components/paper-art';
import { applicationNeeds, isJobOpen, isJobPublic } from '@/services/rules';
import { profileParts } from '@/lib/profile-form';

export default async function Apply({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const user = await requireUser('TEACHER', `/jobs/${id}/apply`);
    const job = await getJob(id);
    if (!job)
        notFound();
    const applied = (await teacherApplications(user.id)).find(a => a.job_id === id);
    if (applied)
        redirect(`/teacher/applications/${applied.id}`);
    // As on the post's own page: whoever has the address of a hidden one learns neither its title nor its school.
    if (!isJobPublic(job))
        notFound();
    const profile = await getProfile(user.id);
    const needs = applicationNeeds(profile, job);
    const open = isJobOpen(job, job.school_active, job.verification);
    return <PublicLayout><div className="container apply-page"><PageHeading title="สมัครงาน" description={`${job.title} ที่${job.school_name}`}/>
        {!open ? <div className="step-form step-done"><h2>ตำแหน่งนี้ปิดรับหรือหมดเขตแล้ว</h2><p>ยังมีโรงเรียนอื่นที่กำลังมองหาคุณครูอยู่</p><div className="step-actions"><ButtonLink href="/jobs">ดูงานที่เปิดรับ</ButtonLink></div></div>
            : needs.length || !profile ? <div className="step-layout">
                <aside className="step-board"><div className="step-picture"><LetterArt written={0}/></div><div className="step-summary"><p className="step-figure">อีก {needs.length} อย่าง</p><p>ก็เขียนใบสมัครนี้ได้</p></div></aside>
                <div className="step-form step-done"><h2>ก่อนสมัคร เติมข้อมูลอีกนิด</h2><p>โรงเรียนต้องใช้ข้อมูลเหล่านี้พิจารณา กรอกครั้งเดียว แล้วใช้สมัครได้ทุกงาน</p>
                    <ul className="step-links">{needs.map(need => <li key={need.text}><Link href={`/teacher/profile?${new URLSearchParams({ part: need.part, next: `/jobs/${job.id}/apply` })}`}>
                        <span>{need.text}<small>อยู่ในส่วน{profileParts.find(part => part.id === need.part)!.name}</small></span><ArrowRight size={17} aria-hidden="true"/></Link></li>)}</ul></div>
            </div>
            : <ApplicationForm job={{ id: job.id, title: job.title, school_name: job.school_name, form_version_id: job.form_version_id }} user={{ id: user.id, name: user.name, email: user.email }} profile={profile}
                fields={await getFields(job.form_version_id)} resumeName={profile.resume_id ? (await getDocument(profile.resume_id))?.name : undefined} notice={<OfficialProcessNote schoolType={job.school_type}/>}/>}
    </div></PublicLayout>;
}
