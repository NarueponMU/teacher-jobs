import { notFound } from 'next/navigation';
import { MapPin, ExternalLink } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { getSchool, listJobs, getProfile, getSavedIds } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { SchoolLogo, Verified, JobCard, SectionHeading, EmptyState } from '@/components/ui';
export default async function SchoolDetail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const user = await currentUser();
    const school = await getSchool((await params).id);
    if (!school?.active || school.verification !== 'VERIFIED')
        notFound();
    const [jobs, profile, saved] = await Promise.all([listJobs({ schoolId: school.id }), user?.role === 'TEACHER' ? getProfile(user.id) : null, user?.role === 'TEACHER' ? getSavedIds(user.id) : [] as string[]]);
    return <PublicLayout user={user}><section className="page-hero"><div className="container detail-head"><SchoolLogo school={school} size="large"/><div><Verified /><h1>{school.name}</h1><p>{school.school_type}<span>·</span><MapPin size={13}/>{school.district} · {school.province}</p></div></div></section><div className="container" style={{ paddingTop: 30, paddingBottom: 60 }}><section className="panel"><h2>รู้จักโรงเรียน</h2><p className="prose">{school.about}</p><div className="info-divider"/><h3>สวัสดิการและวัฒนธรรมการทำงาน</h3><p className="prose">{school.benefits}</p>{school.website && <a href={school.website} target="_blank" rel="noreferrer" className="text-link" style={{ fontSize: 12, marginTop: 20 }}>เว็บไซต์โรงเรียน<ExternalLink size={15}/></a>}</section><section style={{ marginTop: 35 }}><SectionHeading title="ตำแหน่งที่เปิดรับ" description={`${jobs.length} โอกาสสำหรับคุณครู`}/>{jobs.length ? <div className="jobs-grid">{jobs.map(j => <JobCard key={j.id} job={j} profile={profile} saved={saved.includes(j.id)} loggedIn={user?.role === 'TEACHER'}/>)}</div> : <EmptyState title="ยังไม่มีตำแหน่งที่เปิดรับในขณะนี้"/>}</section></div></PublicLayout>;
}
