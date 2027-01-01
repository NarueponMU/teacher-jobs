import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileText, ShieldCheck } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { listHires, listSchools, getNotifications } from '@/repositories';
import { query } from '@/lib/db';
import type { User } from '@/lib/types';
import { AdminJobTabs, PageHeading, Badge, SchoolLogo, EmptyState } from '@/components/ui';
import { ActionButton } from '@/components/actions';
import { ReasonButton } from '@/components/reason-button';
import { ReviewSchool } from '@/components/school-forms';
import { NotificationsPage } from '@/components/portal-widgets';
import { date } from '@/lib/format';
import { applicationLabels, verificationLabels, jobLabels, heldLabel } from '@/messages/th';
import { isHeld } from '@/services/rules';
/** Why a school or an account is suspended, in the table that lists it. */
const suspendedFor = ({ active, suspended_for }: { active: number; suspended_for: string }) => !active && suspended_for && <div className="hold-note"><b>เหตุผลที่ระงับ</b> {suspended_for}</div>;
export default async function Section({ params }: {
    params: Promise<{
        section: string;
    }>;
}) {
    const user = await requireUser('ADMIN');
    const { section } = await params;
    if (section === 'notifications')
        return <NotificationsPage notifications={await getNotifications(user.id)}/>;
    if (section === 'schools') {
        const schools = await listSchools(false);
        const submissions = await query<{
            id: string;
            school_id: string;
            evidence_id: string;
            note: string;
            created_at: string;
            decision: string;
        }>("SELECT * FROM school_verifications ORDER BY created_at DESC");
        const pending = schools.filter(s => s.verification === 'PENDING');
        return <><PageHeading title="ตรวจสอบและจัดการโรงเรียน" description="ตรวจสอบหลักฐานโรงเรียนก่อนอนุญาตให้เผยแพร่ประกาศงาน"/>{pending.map(s => { const submission = submissions.find(v => v.school_id === s.id && v.decision === 'PENDING'); return <article className="school-verification-card" key={s.id}><div className="school-verification-head"><SchoolLogo school={s}/><div><h2>{s.name}</h2><p>{s.school_type} · {s.district} · {s.province}</p></div><Badge tone="cream">รอตรวจสอบ</Badge></div><p className="prose" style={{ fontSize: 12 }}>{s.about}</p>{submission && <><p className="verification-meta" style={{ marginTop: 15 }}>{submission.note}</p><a href={'/api/documents/' + submission.evidence_id} target="_blank" rel="noreferrer" className="btn btn-secondary small" style={{ marginBottom: 20 }}><FileText size={15}/>ดาวน์โหลดหลักฐานตรวจสอบ</a></>}<ReviewSchool id={s.id} submission={submission?.id}/></article>; })}{!pending.length && <div className="notice info"><ShieldCheck size={21}/><p>ไม่มีโรงเรียนรอตรวจสอบในขณะนี้</p></div>}<h2 style={{ fontSize: 19, margin: '25px 0 18px' }}>โรงเรียนทั้งหมด {schools.length} แห่ง</h2><div className="table-wrap"><table><thead><tr><th>โรงเรียน</th><th>จังหวัด</th><th>การยืนยัน</th><th>การใช้งาน</th><th>จัดการ</th></tr></thead><tbody>{schools.map(s => <tr key={s.id}><td><h3>{s.name}</h3><p className="muted">{s.school_type}</p>{suspendedFor(s)}</td><td>{s.province}</td><td><Badge tone={s.verification === 'VERIFIED' ? 'green' : 'cream'}>{verificationLabels[s.verification]}</Badge></td><td><Badge tone={s.active ? 'green' : 'red'}>{s.active ? 'ใช้งานปกติ' : 'ถูกระงับ'}</Badge></td><td>{s.active ? <ReasonButton endpoint="admin" data={{ id: s.id, action: 'suspend-school' }} variant="danger" title="ระงับโรงเรียนนี้" about={`ประกาศของ${s.name}จะหยุดแสดง และโรงเรียนจะจัดการผู้สมัครไม่ได้จนกว่าจะคืนสิทธิ์ โรงเรียนจะได้อ่านเหตุผลนี้`} label="เหตุผลที่ระงับ" action="ระงับโรงเรียน">ระงับโรงเรียน</ReasonButton>
            : <ActionButton endpoint="admin" data={{ id: s.id, action: 'restore-school' }} confirm={`คืนสิทธิ์ใช้งานให้${s.name}? โรงเรียนจะได้รับแจ้ง`}>คืนสิทธิ์</ActionButton>}</td></tr>)}</tbody></table></div></>;
    }
    if (section === 'users') {
        const users = await query<User & { suspended_for: string }>('SELECT id,name,email,role,active,suspended_for,created_at FROM users ORDER BY created_at DESC');
        return <><PageHeading title="บัญชีผู้ใช้งาน" description="ดูแลสิทธิ์และสถานะบัญชีบนแพลตฟอร์ม"/><div className="table-wrap"><table><thead><tr><th>ผู้ใช้</th><th>ประเภทบัญชี</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>{users.map(u => <tr key={u.id}><td><h3>{u.name}</h3><p className="muted">{u.email}</p>{suspendedFor(u)}</td><td>{{ TEACHER: 'คุณครู', SCHOOL: 'โรงเรียน', ADMIN: 'แอดมิน' }[u.role]}</td><td><Badge tone={u.active ? 'green' : 'red'}>{u.active ? 'ใช้งาน' : 'ถูกระงับ'}</Badge></td><td>{u.role !== 'ADMIN' && (u.active ? <ReasonButton endpoint="admin" data={{ action: 'suspend-user', id: u.id }} variant="danger" title="ระงับบัญชีนี้" about={`${u.name} จะถูกออกจากระบบทุกเครื่องและเข้าใหม่ไม่ได้จนกว่าจะคืนสิทธิ์ เจ้าของบัญชีจะได้อ่านเหตุผลนี้เมื่อเข้าสู่ระบบ`} label="เหตุผลที่ระงับ" action="ระงับบัญชี">ระงับบัญชี</ReasonButton>
            : <ActionButton endpoint="admin" data={{ action: 'restore-user', id: u.id }} confirm={`คืนสิทธิ์ใช้งานให้ ${u.name}?`}>คืนสิทธิ์</ActionButton>)}</td></tr>)}</tbody></table></div></>;
    }
    if (section === 'jobs') {
        const jobs = await query<{
            id: string;
            title: string;
            status: string;
            school_name: string;
            closes_at: string;
            admin_hold: string;
            hold_appeal: string;
        }>("SELECT j.id,j.title,j.status,s.name AS school_name,j.closes_at,j.admin_hold,j.hold_appeal FROM job_posts j JOIN schools s ON s.id=j.school_id ORDER BY j.created_at DESC");
        const read = (id: string) => <Link href={'/jobs/' + id} className="text-link">ดูประกาศ</Link>;
        const release = (id: string) => <ActionButton endpoint="admin" data={{ action: 'release-job', id }} confirm="ให้โรงเรียนเผยแพร่ประกาศนี้ได้อีกครั้ง? โรงเรียนจะได้รับแจ้งและเป็นผู้กดเผยแพร่เอง">ให้เผยแพร่ได้</ActionButton>;
        const hold = ({ id, title, school_name }: typeof jobs[number], again = false) => <ReasonButton endpoint="admin" data={{ action: 'pause-job', id }} variant="danger" title={again ? 'พักประกาศนี้ต่อ' : 'พักประกาศนี้'} about={`${title} ของ${school_name} จะไม่แสดงต่อคุณครู และโรงเรียนเผยแพร่เองไม่ได้จนกว่าทีมงานจะปลดให้ โรงเรียนจะได้อ่านเหตุผลนี้`} label="เหตุผลที่พัก" action={again ? 'พักต่อ' : 'พักประกาศ'}>{again ? 'พักต่อ' : 'พักประกาศ'}</ReasonButton>;
        return <><PageHeading title="ตรวจสอบประกาศงาน" description="พักประกาศที่ต้องตรวจสอบเพิ่มเติม โรงเรียนจะเผยแพร่ได้อีกครั้งเมื่อคุณปลดให้"/><AdminJobTabs current="/admin/jobs"/>
            {jobs.filter(j => isHeld(j) && j.hold_appeal).map(j => <article className="school-verification-card" key={j.id}>
                <div className="school-verification-head"><div><h2>{j.title}</h2><p>{j.school_name}</p></div><Badge tone="cream">ขอตรวจอีกครั้ง</Badge></div>
                <dl className="hold-case"><dt>เหตุผลที่พัก</dt><dd>{j.admin_hold}</dd><dt>โรงเรียนตอบว่า</dt><dd>{j.hold_appeal}</dd></dl>
                <div className="table-actions">{read(j.id)}{release(j.id)}{hold(j, true)}</div>
            </article>)}
            <div className="table-wrap"><table><thead><tr><th>ประกาศงาน</th><th>สถานะ</th><th>วันปิดรับ</th><th>จัดการ</th></tr></thead><tbody>{jobs.map(j => <tr key={j.id}><td><h3>{j.title}</h3><p className="muted">{j.school_name}</p>{isHeld(j) && <div className="hold-note"><b>เหตุผลที่พัก</b> {j.admin_hold}</div>}</td><td><Badge tone={isHeld(j) ? 'cream' : undefined}>{isHeld(j) ? heldLabel : jobLabels[j.status]}</Badge></td><td>{date(j.closes_at)}</td><td><div className="table-actions">{isHeld(j) ? <>{read(j.id)}{release(j.id)}</> : ['PUBLISHED', 'PAUSED'].includes(j.status) && hold(j)}</div></td></tr>)}</tbody></table></div></>;
    }
    if (section === 'hires') {
        const hires = await listHires();
        return <><PageHeading title="การจ้างที่บันทึกไว้" description="ถ้าบันทึกผิดคนหรือผิดตำแหน่ง แก้ได้ที่นี่ คุณครูและโรงเรียนจะได้อ่านเหตุผลของคุณ"/><AdminJobTabs current="/admin/hires"/>
            {hires.length ? <div className="table-wrap"><table><thead><tr><th>คุณครู / ตำแหน่ง</th><th>บันทึกเมื่อ</th><th>จัดการ</th></tr></thead><tbody>{hires.map(h => <tr key={h.id}><td><h3>{h.teacher_name}</h3><p className="muted">{h.job_title}<br />{h.school_name}</p></td><td>{date(h.hired_at, true)}<p className="muted">{h.accepted ? 'คุณครูตอบรับเอง' : 'โรงเรียนเป็นผู้บันทึก'}</p></td>
                <td><div className="table-actions"><ReasonButton endpoint="admin" data={{ action: 'undo-hire', id: h.id }} title="แก้การจ้างที่บันทึกผิด" about={`ใบสมัครของ ${h.teacher_name} ตำแหน่ง${h.job_title} ที่${h.school_name} จะกลับไปเป็น “${applicationLabels.OFFERED}” และได้อัตราว่างคืนหนึ่งที่ ประกาศที่ปิดไปแล้วไม่เปิดกลับเอง คุณครูและโรงเรียนจะได้อ่านเหตุผลนี้`} label="เหตุผลที่แก้" action="แก้การจ้าง">แก้การจ้าง</ReasonButton></div></td></tr>)}</tbody></table></div>
                : <EmptyState title="ยังไม่มีการจ้าง" description="เมื่อคุณครูตอบรับข้อเสนอหรือโรงเรียนยืนยันการจ้าง รายชื่อจะอยู่ที่นี่"/>}</>;
    }
    if (section === 'audit') {
        const logs = await query<{
            id: string;
            action: string;
            entity_id: string;
            detail: string;
            name: string | null;
            created_at: string;
        }>('SELECT a.*,u.name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 200');
        return <><PageHeading title="ประวัติการทำรายการ" description="การเปลี่ยนแปลงล่าสุด 200 รายการ สำหรับตรวจสอบย้อนหลัง"/>{logs.length ? <div className="table-wrap"><table><thead><tr><th>วันที่และเวลา</th><th>ผู้ดำเนินการ</th><th>การทำรายการ</th><th>หมายเหตุ</th></tr></thead><tbody>{logs.map(log => <tr key={log.id}><td style={{ whiteSpace: 'nowrap' }}>{date(log.created_at, true)}</td><td>{log.name || 'ระบบ'}</td><td style={{ overflowWrap: 'anywhere' }}>{log.action}<p className="help-text">{log.entity_id}</p></td><td>{log.detail || '—'}</td></tr>)}</tbody></table></div> : <EmptyState />}</>;
    }
    notFound();
}
