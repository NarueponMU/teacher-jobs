import Link from 'next/link';
import { ArrowRight, CheckCircle2, Plus, ExternalLink, Sparkles, ShieldCheck, UsersRound } from 'lucide-react';
import type { School, User, Membership } from '@/lib/types';
import { json } from '@/lib/types';
import { schoolJobs, schoolApplications, invitationsToday, invitedTeachers } from '@/repositories';
import { query } from '@/lib/db';
import { date } from '@/lib/format';
import { kindOf } from '@/lib/schools';
import { applicationLabels, verificationLabels, jobLabels, heldLabel } from '@/messages/th';
import { PageHeading, ButtonLink, Badge, EmptyState, SchoolTabs } from './ui';
import { ActionButton } from './actions';
import { ReasonButton } from './reason-button';
import { VerificationForm } from './school-forms';
import { BenefitList, SchoolForm, SchoolRoof } from './school-hall';
import { ApplicantBoard, type ApplicantRow } from './applicant-board';
import { matchJob } from '@/services/matching';
import { asksForPapers, INVITES_PER_DAY, isHeld, isJobOpen, isSchoolProfileComplete, jobMoves } from '@/services/rules';
import { VerificationStep } from './layouts';
import { discoverCandidates } from '@/services/applications';
import type { Profile } from '@/lib/types';
export async function SchoolProfileSection({ school, member }: {
    school: School;
    member: Membership;
}) {
    const verified = school.verification === 'VERIFIED';
    const openings = verified ? (await schoolJobs(school.id)).filter(job => isJobOpen(job, school.active, school.verification)).length : 0;
    return <>
        <PageHeading title="ข้อมูลโรงเรียน" description="คุณครูรู้จักโรงเรียนของคุณจากข้อมูลชุดนี้" action={verified && <ButtonLink href={'/schools/' + school.id} variant="secondary"><ExternalLink size={15}/>ดูหน้าสาธารณะ</ButtonLink>}/>
        <SchoolTabs current="/school/profile" verification={<Badge tone={verified ? 'green' : 'cream'}>{verificationLabels[school.verification]}</Badge>}/>
        {member.role === 'RECRUITER' ? <div className="hall" data-kind={kindOf(school.school_type)}>
            <SchoolRoof school={school} initials={school.initials} hiring={openings > 0} verified={verified}/>
            <div className="hall-wall is-read"><div className="hall-rooms">
                <section><h2>รู้จักโรงเรียน</h2><p className="prose">{school.about || 'ยังไม่มีคำแนะนำโรงเรียน'}</p></section>
                {school.benefits.trim() && <section><h2>สวัสดิการที่มีให้คุณครู</h2><BenefitList text={school.benefits}/></section>}
                {school.website && <section><h2>เว็บไซต์</h2><a href={school.website} target="_blank" rel="noreferrer" className="text-link">{school.website}<ExternalLink size={15} aria-hidden="true"/></a></section>}
                <p className="hall-note">เฉพาะเจ้าของและผู้ดูแลโรงเรียนที่แก้ไขข้อมูลส่วนนี้ได้</p>
            </div></div>
        </div> : <SchoolForm school={school} owner={member.user_id} openings={openings}/>}
    </>;
}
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
    const canSend = member.role !== 'RECRUITER' && asksForPapers(school), hasJobs = (await schoolJobs(school.id)).length > 0;
    const status = { DRAFT: 'แนบเอกสารให้ทีมงานตรวจสอบ ผ่านแล้วจึงเผยแพร่ประกาศงานได้', NEEDS_INFO: 'ส่งเอกสารอีกครั้งตามที่ทีมงานขอ', PENDING: 'ทีมงานกำลังตรวจสอบเอกสาร ผลจะขึ้นที่กระดิ่งแจ้งเตือน ระหว่างนี้เตรียมประกาศเป็นฉบับร่างไว้ได้', VERIFIED: 'เผยแพร่ประกาศงานได้แล้ว' }[school.verification];
    const now = `สถานะปัจจุบัน: ${verificationLabels[school.verification]}`, unready = canSend && !isSchoolProfileComplete(school);
    return <>
        <PageHeading title="ยืนยันโรงเรียน" description="ตรวจสอบข้อมูลก่อนเปิดรับสมัคร เพื่อสร้างความมั่นใจให้คุณครู"/>
        <SchoolTabs current="/school/verification"/>
        {unready && !school.verification_note ? <VerificationStep school={school} member={member} reason={now}/> : <div className="notice info"><ShieldCheck size={22}/><div>
            <h3>{now}</h3>
            <p>{school.verification !== 'PENDING' && school.verification_note || status}</p>
            {!asksForPapers(school) && (hasJobs || member.role === 'RECRUITER' ? <Link href="/school/jobs" className="text-link">ดูประกาศงาน<ArrowRight size={15}/></Link>
                : <Link href="/school/jobs/new" className="text-link">{school.verification === 'VERIFIED' ? 'สร้างประกาศงาน' : 'เตรียมประกาศงาน'}<ArrowRight size={15}/></Link>)}
        </div></div>}
        {unready ? school.verification_note && <VerificationStep school={school} member={member} reason="ก่อนส่งเอกสาร เติมข้อมูลโรงเรียนให้ครบ"/> : canSend && <VerificationForm school={school}/>}
        <section className="panel"><h2>ประวัติการส่งตรวจสอบ</h2>{submissions.length ? <ol className="timeline">{submissions.map(s => <li key={s.id}>{verificationLabels[s.decision] || s.decision}<small>{date(s.created_at, true)}</small><p>{s.note}</p></li>)}</ol> : <p className="muted" style={{ fontSize: 14 }}>ยังไม่มีประวัติการส่งตรวจสอบ</p>}</section>
    </>;
}
export async function SchoolJobsSection({ school, member }: {
    school: School;
    member: Membership;
}) { const jobs = await schoolJobs(school.id); return <><PageHeading title="ประกาศงาน" description="จัดการตำแหน่งที่เปิดรับและฉบับร่างของโรงเรียน" action={member.role !== 'RECRUITER' && <ButtonLink href="/school/jobs/new"><Plus size={16}/>สร้างประกาศงาน</ButtonLink>}/><VerificationStep school={school} member={member} reason="เผยแพร่ได้เมื่อโรงเรียนผ่านการยืนยัน"/>{jobs.length ? <div className="table-wrap"><table><thead><tr><th>ตำแหน่งงาน</th><th>อัตรา</th><th>ปิดรับ</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>{jobs.map(job => <tr key={job.id}><td><h3>{job.title}</h3><p className="muted">{job.subject_name} · {job.level}</p>{isHeld(job) && <div className="hold-note"><b>เหตุผลที่พัก</b> {job.admin_hold}{job.hold_appeal ? <small>ส่งคำขอตรวจอีกครั้งแล้ว รอทีมงานตอบ</small> : member.role !== 'RECRUITER' && <ReasonButton endpoint="jobs/review" data={{ id: job.id }} title="ขอให้ทีมงานตรวจอีกครั้ง" about={`ทีมงานพักประกาศนี้เพราะ: ${job.admin_hold}`} label="บอกทีมงานว่าทำไมประกาศนี้ควรเผยแพร่ได้" action="ส่งให้ทีมงาน">ขอตรวจอีกครั้ง</ReasonButton>}</div>}</td><td>{job.vacancies}</td><td>{date(job.closes_at)}</td><td><Badge tone={job.status === 'PUBLISHED' ? 'green' : isHeld(job) ? 'cream' : 'gray'}>{job.status === 'PUBLISHED' && new Date(job.closes_at) <= new Date() ? 'หมดเขต' : isHeld(job) ? heldLabel : jobLabels[job.status]}</Badge></td><td><div className="table-actions"><Link href={'/jobs/' + job.id} className="text-link">ดูประกาศ</Link>{member.role !== 'RECRUITER' && <>{job.status === 'DRAFT' && <Link href={`/school/jobs/${job.id}/edit`} className="btn btn-secondary">แก้ไข</Link>}{jobMoves(job).filter(status => status !== 'PUBLISHED' || school.verification === 'VERIFIED').map(status => <ActionButton key={status} endpoint="jobs/status" data={{ id: job.id, status }} variant={status === 'PUBLISHED' ? 'primary' : 'secondary'} confirm={status === 'CLOSED' ? 'ปิดรับสมัครตำแหน่งนี้? ครูจะสมัครเพิ่มเติมไม่ได้' : undefined}>{status === 'PUBLISHED' ? 'เผยแพร่' : jobLabels[status]}</ActionButton>)}</>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="ยังไม่มีประกาศงาน" description="เริ่มต้นด้วยตำแหน่งแรกที่โรงเรียนของคุณกำลังมองหา" href={member.role === 'RECRUITER' ? undefined : '/school/jobs/new'} label="สร้างประกาศงาน"/>}<p className="summary-note">คุณสมบัติและแบบฟอร์มของงานที่เผยแพร่แล้วถูกล็อก หากเปลี่ยนเงื่อนไขให้สร้างประกาศใหม่</p></>; }
export async function SchoolApplicantsSection({ school, status }: {
    school: School;
    /** The step to show first, for a link that is about it. */
    status?: string;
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
    return <><PageHeading title="จัดการผู้สมัคร" description="รู้จักความสามารถ คัดกรองอย่างมีเหตุผล และติดตามทุกขั้นตอน"/><ApplicantBoard key={status} initialStatus={status && status in applicationLabels ? status : ''} rows={rows} jobs={jobs.map(j => ({ id: j.id, title: j.title }))}/></>;
}
/** As many teachers as a school is shown at once. */
const CANDIDATES_SHOWN = 100;
export async function SchoolCandidatesSection({ user, school, member, jobId }: {
    user: User;
    school: School;
    member: Membership;
    jobId?: string;
}) {
    const heading = <PageHeading title="ค้นหาคุณครู" description="เฉพาะครูที่เปิดรับงานและอนุญาตให้โรงเรียนค้นพบโปรไฟล์"/>;
    if (school.verification !== 'VERIFIED')
        return <>{heading}<VerificationStep school={school} member={member} reason="ค้นหาครูได้เมื่อโรงเรียนผ่านการยืนยัน"/></>;
    const jobs = await schoolJobs(school.id);
    const open = jobs.filter(job => isJobOpen(job, school.active, school.verification));
    // A post teachers can apply for is the one to look for teachers with, so the first of them is chosen already.
    const selected = jobs.find(j => j.id === jobId) ?? open[0], inviting = open.includes(selected);
    const [invited, applications, sentToday] = inviting ? await Promise.all([invitedTeachers(selected.id), schoolApplications(school.id), invitationsToday(school.id)]) : [[], [], 0];
    const left = Math.max(0, INVITES_PER_DAY - sentToday);
    const candidates = await discoverCandidates(user, selected);
    const rows = candidates.slice(0, CANDIDATES_SHOWN);
    return <>{heading}
        {jobs.length > 0 && <form className="toolbar" action="/school/candidates"><div className="toolbar-group"><label htmlFor="candidate-job">คะแนนตรงกับตำแหน่ง</label><select id="candidate-job" name="job" key={selected?.id} defaultValue={selected?.id ?? ''}>{!selected && <option value="">เลือกตำแหน่งงาน</option>}{jobs.map(j => <option key={j.id} value={j.id}>{j.title}{open.includes(j) ? '' : ` (${j.status === 'PUBLISHED' ? 'หมดเขต' : jobLabels[j.status]})`}</option>)}</select><button className="btn small" type="submit">แสดงผล</button></div></form>}
        <div className="notice info"><UsersRound size={20}/><div>
            <p>{inviting ? 'คุณครูที่คุณชวนจะได้รับแจ้งพร้อมลิงก์ไปที่ประกาศนี้ ' : 'ชวนคุณครูสมัครได้เมื่อมีประกาศที่เปิดรับสมัคร '}ข้อมูลติดต่อและ Resume จะเปิดให้โรงเรียนเมื่อครูส่งใบสมัครเท่านั้น</p>
            {inviting ? <p>{left ? `วันนี้ส่งคำชวนได้อีก ${left} จาก ${INVITES_PER_DAY} ครั้ง` : `วันนี้ส่งคำชวนครบ ${INVITES_PER_DAY} ครั้งแล้ว ส่งต่อได้พรุ่งนี้`}</p>
                : <Link href="/school/jobs" className="text-link">ดูประกาศงาน<ArrowRight size={15}/></Link>}
        </div></div>
        {candidates.length > rows.length && <p className="candidate-count">แสดง {rows.length} คน{selected ? 'ที่ตรงกับตำแหน่งนี้มากที่สุด' : 'ที่อัปเดตโปรไฟล์ล่าสุด'} จากคุณครูทั้งหมด {candidates.length} คน</p>}
        {rows.length ? <div className="candidate-grid">{rows.map(c => {
            const application = applications.find(a => a.job_id === selected?.id && a.teacher_id === c.user_id);
            const action = !inviting ? null
                : application ? <Link href={`/school/applicants/${application.id}`} className="text-link">สมัครแล้ว เปิดใบสมัคร<ArrowRight size={15}/></Link>
                : invited.includes(c.user_id) ? <span className="candidate-invited"><CheckCircle2 size={17} aria-hidden="true"/>ชวนแล้ว</span>
                : left > 0 && <ActionButton endpoint="candidates/invite" data={{ job_id: selected.id, teacher_id: c.user_id }}>ชวนสมัครงานนี้</ActionButton>;
            return <article className="candidate-card" key={c.user_id}><span className="avatar">{c.name.slice(0, 1)}</span><h3>{c.name}</h3><p>{c.headline}</p><p style={{ marginTop: 12 }}>{c.province} · ประสบการณ์ {c.years} ปี</p><Badge>{c.subject_name || 'ยังไม่ระบุสาระ'}</Badge>{selected && <span className="match-score"><Sparkles size={13}/>ตรงกับตำแหน่ง {c.score ?? 0}%</span>}
                {action && <div className="candidate-action">{action}</div>}
            </article>;
        })}</div> : <EmptyState title="ยังไม่มีคุณครูเปิดให้ค้นพบโปรไฟล์" description="ระหว่างนี้คุณครูยังสมัครเข้ามาทางประกาศงานได้ตามปกติ" href="/school/jobs" label="ดูประกาศงาน"/>}
    </>;
}
