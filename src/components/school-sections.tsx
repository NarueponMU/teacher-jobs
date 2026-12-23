import Link from 'next/link';
import { Plus, ExternalLink, Sparkles, ShieldCheck, UsersRound } from 'lucide-react';
import type { School, User, Membership } from '@/lib/types';
import { json } from '@/lib/types';
import { schoolJobs, schoolApplications, getProfile } from '@/repositories';
import { query } from '@/lib/db';
import { date } from '@/lib/format';
import { verificationLabels, jobLabels } from '@/messages/th';
import { PageHeading, ButtonLink, Badge, EmptyState, SchoolLogo, Verified, SchoolTabs } from './ui';
import { ActionButton } from './actions';
import { SchoolForm, VerificationForm } from './school-forms';
import { ApplicantBoard, type ApplicantRow } from './applicant-board';
import { matchJob } from '@/services/matching';
import { isSchoolProfileComplete } from '@/services/rules';
import { ProfileFirstNotice } from './layouts';
import { discoverCandidates } from '@/services/applications';
import type { Profile } from '@/lib/types';
export function SchoolProfileSection({ school, member }: {
    school: School;
    member: Membership | null;
}) { return <><PageHeading title="โปรไฟล์โรงเรียน" description="ให้คุณครูได้รู้จักตัวตนและวัฒนธรรมของโรงเรียน" action={school.verification === 'VERIFIED' && <ButtonLink href={'/schools/' + school.id} variant="secondary"><ExternalLink size={15}/>ดูหน้าสาธารณะ</ButtonLink>}/><SchoolTabs current="/school/profile"/><div className="split-layout">{member?.role === 'RECRUITER' ? <div className="panel"><SchoolLogo school={school}/><h2 style={{ marginTop: 20 }}>{school.name}</h2><p className="prose">{school.about}</p><p className="help-text">เฉพาะเจ้าของและผู้ดูแลโรงเรียนที่แก้ไขข้อมูลส่วนนี้ได้</p></div> : <SchoolForm school={school}/>}<aside className="panel profile-aside"><SchoolLogo school={school} size="large"/><h2 style={{ marginTop: 17 }}>{school.name}</h2><p>{school.school_type} · {school.province}</p><div style={{ marginTop: 12 }}>{school.verification === 'VERIFIED' ? <Verified /> : <Badge tone="cream">{verificationLabels[school.verification]}</Badge>}</div><div className="info-divider"/><p>ข้อมูลที่ชัดเจนช่วยให้คุณครูเลือกโรงเรียนที่เหมาะกับตนเองได้ง่ายขึ้น</p></aside></div></>; }
export async function VerificationSection({ school, member }: {
    school: School;
    member: Membership;
}) {
    const submissions = await query<{
        id: string;
        note: string;
        decision: string;
        created_at: string;
    }>('SELECT * FROM school_verifications WHERE school_id=$1 ORDER BY created_at DESC', [school.id]);
    return <><PageHeading title="ยืนยันโรงเรียน" description="ตรวจสอบข้อมูลก่อนเปิดรับสมัคร เพื่อสร้างความมั่นใจให้คุณครู"/><SchoolTabs current="/school/verification"/><div className="notice info"><ShieldCheck size={22}/><div><h3>สถานะปัจจุบัน: {verificationLabels[school.verification]}</h3><p>{school.verification_note || (school.verification === 'VERIFIED' ? 'คุณสามารถเผยแพร่ประกาศงานได้แล้ว' : school.verification === 'PENDING' ? 'แอดมินกำลังตรวจสอบเอกสาร ไม่มีการส่งอีเมลจริงในระยะต้นแบบ' : 'ส่งเอกสารยืนยันโรงเรียนเพื่อให้แอดมินตรวจสอบ')}</p></div></div>{['DRAFT', 'NEEDS_INFO'].includes(school.verification) && member.role !== 'RECRUITER' && (isSchoolProfileComplete(school) ? <VerificationForm school={school}/> : <ProfileFirstNotice/>)}<section className="panel"><h2>ประวัติการส่งตรวจสอบ</h2>{submissions.length ? <ol className="timeline">{submissions.map(s => <li key={s.id}>{verificationLabels[s.decision] || s.decision}<small>{date(s.created_at, true)}</small><p>{s.note}</p></li>)}</ol> : <p className="muted" style={{ fontSize: 12 }}>ยังไม่มีประวัติการส่งตรวจสอบ</p>}</section></>;
}
export async function SchoolJobsSection({ school, member }: {
    school: School;
    member: Membership;
}) { const jobs = await schoolJobs(school.id); const allowed: Record<string, string[]> = { DRAFT: ['PUBLISHED', 'ARCHIVED'], PUBLISHED: ['PAUSED', 'CLOSED'], PAUSED: ['PUBLISHED', 'CLOSED'], CLOSED: ['ARCHIVED'], EXPIRED: ['ARCHIVED'], ARCHIVED: [] }; return <><PageHeading title="ประกาศงาน" description="จัดการตำแหน่งที่เปิดรับและฉบับร่างของโรงเรียน" action={member.role !== 'RECRUITER' && <ButtonLink href="/school/jobs/new"><Plus size={16}/>สร้างประกาศงาน</ButtonLink>}/>{jobs.length ? <div className="table-wrap"><table><thead><tr><th>ตำแหน่งงาน</th><th>อัตรา</th><th>ปิดรับ</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>{jobs.map(job => <tr key={job.id}><td><h3>{job.title}</h3><p className="muted">{job.subject_name} · {job.level}</p></td><td>{job.vacancies}</td><td>{date(job.closes_at)}</td><td><Badge tone={job.status === 'PUBLISHED' ? 'green' : 'gray'}>{job.status === 'PUBLISHED' && new Date(job.closes_at) <= new Date() ? 'หมดเขต' : jobLabels[job.status]}</Badge></td><td><div className="table-actions"><Link href={'/jobs/' + job.id} className="text-link">ดูประกาศ</Link>{member.role !== 'RECRUITER' && <>{job.status === 'DRAFT' && <Link href={`/school/jobs/${job.id}/edit`} className="btn btn-secondary">แก้ไข</Link>}{allowed[job.status]?.map(status => <ActionButton key={status} endpoint="jobs/status" data={{ id: job.id, status }} variant={status === 'PUBLISHED' ? 'primary' : 'secondary'} confirm={status === 'CLOSED' ? 'ปิดรับสมัครตำแหน่งนี้? ครูจะสมัครเพิ่มเติมไม่ได้' : undefined}>{status === 'PUBLISHED' ? 'เผยแพร่' : jobLabels[status]}</ActionButton>)}</>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="ยังไม่มีประกาศงาน" description="เริ่มต้นด้วยตำแหน่งแรกที่โรงเรียนของคุณกำลังมองหา" href={member.role === 'RECRUITER' ? undefined : '/school/jobs/new'} label="สร้างประกาศงาน"/>}<p className="summary-note">คุณสมบัติและแบบฟอร์มของงานที่เผยแพร่แล้วถูกล็อก หากเปลี่ยนเงื่อนไขให้สร้างประกาศใหม่</p></>; }
export async function SchoolApplicantsSection({ school }: {
    school: School;
}) {
    const [applications, jobs] = await Promise.all([schoolApplications(school.id), schoolJobs(school.id)]);
    const rows: ApplicantRow[] = applications.map(a => {
        const p = json<{
            profile: Profile;
        }>(a.snapshot, { profile: {} as Profile }).profile;
        const job = jobs.find(j => j.id === a.job_id);
        const match = job ? matchJob(p, job) : null;
        return { id: a.id, teacher_name: a.teacher_name, job_id: a.job_id, job_title: a.job_title, status: a.status, created_at: a.created_at, score: match?.score ?? 0, gaps: match?.gaps ?? [] };
    });
    return <><PageHeading title="จัดการผู้สมัคร" description="รู้จักความสามารถ คัดกรองอย่างมีเหตุผล และติดตามทุกขั้นตอน"/><ApplicantBoard rows={rows} jobs={jobs.map(j => ({ id: j.id, title: j.title }))}/></>;
}
export async function SchoolCandidatesSection({ user, school, jobId }: {
    user: User;
    school: School;
    jobId?: string;
}) {
    if (school.verification !== 'VERIFIED')
        return <><PageHeading title="ค้นหาคุณครู"/><div className="notice"><p>ยืนยันโรงเรียนก่อนค้นหาครูที่เปิดให้ค้นพบโปรไฟล์</p></div></>;
    const [candidates, jobs] = await Promise.all([discoverCandidates(user), schoolJobs(school.id)]);
    const selected = jobs.find(j => j.id === jobId);
    const rows = await Promise.all(candidates.map(async (c) => { const score = selected ? matchJob(await getProfile(c.user_id), selected)?.score : null; return { ...c, score }; }));
    if (selected)
        rows.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    return <><PageHeading title="ค้นหาคุณครู" description="เฉพาะครูที่เปิดรับงานและอนุญาตให้โรงเรียนค้นพบโปรไฟล์"/><form className="toolbar" action="/school/candidates"><div className="toolbar-group"><label htmlFor="candidate-job" style={{ fontSize: 11 }}>คะแนนตรงกับตำแหน่ง</label><select id="candidate-job" name="job" defaultValue={jobId || ''}><option value="">เลือกตำแหน่งงาน</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}</select><button className="btn small" type="submit">แสดงผล</button></div></form><div className="notice info"><UsersRound size={20}/><p>หน้านี้แสดงข้อมูลพื้นฐานตามที่ครูอนุญาต ข้อมูลติดต่อและ Resume จะเปิดให้โรงเรียนเมื่อครูส่งใบสมัครเท่านั้น</p></div>{rows.length ? <div className="candidate-grid">{rows.map(c => <article className="candidate-card" key={c.user_id}><span className="avatar">{c.name.slice(0, 1)}</span><h3>{c.name}</h3><p>{c.headline}</p><p style={{ marginTop: 12 }}>{c.province} · ประสบการณ์ {c.years} ปี</p><Badge>{c.subject_name || 'ยังไม่ระบุสาระ'}</Badge>{c.score !== null && <span className="match-score"><Sparkles size={13}/>ตรงกับตำแหน่ง {c.score}%</span>}</article>)}</div> : <EmptyState title="ยังไม่มีคุณครูเปิดให้ค้นพบโปรไฟล์"/>}</>;
}
