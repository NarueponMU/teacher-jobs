import { notFound } from 'next/navigation';
import { FileText, ShieldCheck } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { listSchools, getNotifications } from '@/repositories';
import { query } from '@/lib/db';
import type { User } from '@/lib/types';
import { PageHeading, Badge, SchoolLogo, EmptyState } from '@/components/ui';
import { ActionButton } from '@/components/actions';
import { ReviewSchool } from '@/components/school-forms';
import { NotificationsPage } from '@/components/portal-widgets';
import { date } from '@/lib/format';
import { verificationLabels, jobLabels } from '@/messages/th';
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
        return <><PageHeading eyebrow="VERIFY WITH CARE" title="ตรวจสอบและจัดการโรงเรียน" description="ตรวจสอบหลักฐานโรงเรียนก่อนอนุญาตให้เผยแพร่ประกาศงาน"/>{pending.map(s => { const submission = submissions.find(v => v.school_id === s.id && v.decision === 'PENDING'); return <article className="school-verification-card" key={s.id}><div className="school-verification-head"><SchoolLogo school={s}/><div><h2>{s.name}</h2><p>{s.school_type} · {s.district} · {s.province}</p></div><Badge tone="cream">รอตรวจสอบ</Badge></div><p className="prose" style={{ fontSize: 12 }}>{s.about}</p>{submission && <><p className="verification-meta" style={{ marginTop: 15 }}>{submission.note}</p><a href={'/api/documents/' + submission.evidence_id} target="_blank" rel="noreferrer" className="btn btn-secondary small" style={{ marginBottom: 20 }}><FileText size={15}/>ดาวน์โหลดหลักฐานตรวจสอบ</a></>}<ReviewSchool id={s.id}/></article>; })}{!pending.length && <div className="notice info"><ShieldCheck size={21}/><p>ไม่มีโรงเรียนรอตรวจสอบในขณะนี้</p></div>}<h2 style={{ fontSize: 19, margin: '25px 0 18px' }}>โรงเรียนทั้งหมด {schools.length} แห่ง</h2><div className="table-wrap"><table><thead><tr><th>โรงเรียน</th><th>จังหวัด</th><th>การยืนยัน</th><th>การใช้งาน</th><th>จัดการ</th></tr></thead><tbody>{schools.map(s => <tr key={s.id}><td><h3>{s.name}</h3><p className="muted">{s.school_type}</p></td><td>{s.province}</td><td><Badge tone={s.verification === 'VERIFIED' ? 'green' : 'cream'}>{verificationLabels[s.verification]}</Badge></td><td><Badge tone={s.active ? 'green' : 'red'}>{s.active ? 'ใช้งานปกติ' : 'ถูกระงับ'}</Badge></td><td><ActionButton endpoint="admin" data={{ id: s.id, action: s.active ? 'suspend-school' : 'restore-school' }} variant={s.active ? 'danger' : 'secondary'} confirm={s.active ? 'ระงับโรงเรียนนี้? ประกาศจะหยุดแสดงและโรงเรียนจะจัดการผู้สมัครไม่ได้' : 'คืนสิทธิ์ใช้งานให้โรงเรียนนี้?'}>{s.active ? 'ระงับโรงเรียน' : 'คืนสิทธิ์'}</ActionButton></td></tr>)}</tbody></table></div></>;
    }
    if (section === 'users') {
        const users = await query<User>('SELECT id,name,email,role,active,created_at FROM users ORDER BY created_at DESC');
        return <><PageHeading title="บัญชีผู้ใช้งาน" description="ดูแลสิทธิ์และสถานะบัญชีบนแพลตฟอร์ม"/><div className="table-wrap"><table><thead><tr><th>ผู้ใช้</th><th>ประเภทบัญชี</th><th>สถานะ</th><th>จัดการ</th></tr></thead><tbody>{users.map(u => <tr key={u.id}><td><h3>{u.name}</h3><p className="muted">{u.email}</p></td><td>{{ TEACHER: 'คุณครู', SCHOOL: 'โรงเรียน', ADMIN: 'แอดมิน' }[u.role]}</td><td><Badge tone={u.active ? 'green' : 'red'}>{u.active ? 'ใช้งาน' : 'ถูกระงับ'}</Badge></td><td>{u.role !== 'ADMIN' && <ActionButton endpoint="admin" data={{ action: u.active ? 'suspend-user' : 'restore-user', id: u.id }} variant={u.active ? 'danger' : 'secondary'} confirm={u.active ? 'ระงับบัญชีนี้และยกเลิก session ทั้งหมด?' : 'คืนสิทธิ์ให้บัญชีนี้?'}>{u.active ? 'ระงับบัญชี' : 'คืนสิทธิ์'}</ActionButton>}</td></tr>)}</tbody></table></div></>;
    }
    if (section === 'jobs') {
        const jobs = await query<{
            id: string;
            title: string;
            status: string;
            school_name: string;
            closes_at: string;
        }>("SELECT j.id,j.title,j.status,s.name AS school_name,j.closes_at FROM job_posts j JOIN schools s ON s.id=j.school_id ORDER BY j.created_at DESC");
        return <><PageHeading title="ตรวจสอบประกาศงาน" description="พักประกาศที่ต้องตรวจสอบเพิ่มเติม ประวัติการทำรายการจะถูกบันทึก"/><div className="table-wrap"><table><thead><tr><th>ประกาศงาน</th><th>สถานะ</th><th>วันปิดรับ</th><th>จัดการ</th></tr></thead><tbody>{jobs.map(j => <tr key={j.id}><td><h3>{j.title}</h3><p className="muted">{j.school_name}</p></td><td><Badge>{jobLabels[j.status]}</Badge></td><td>{date(j.closes_at)}</td><td>{j.status === 'PUBLISHED' && <ActionButton endpoint="admin" data={{ action: 'pause-job', id: j.id }} variant="danger" confirm="พักประกาศนี้? ครูจะไม่สามารถสมัครเพิ่มได้">พักประกาศ</ActionButton>}</td></tr>)}</tbody></table></div></>;
    }
    if (section === 'audit') {
        const logs = await query<{
            id: string;
            action: string;
            entity_id: string;
            detail: string;
            name: string;
            created_at: string;
        }>('SELECT a.*,u.name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 200');
        return <><PageHeading title="ประวัติการทำรายการ" description="การเปลี่ยนแปลงล่าสุด 200 รายการ สำหรับตรวจสอบย้อนหลัง"/>{logs.length ? <div className="table-wrap"><table><thead><tr><th>วันที่และเวลา</th><th>ผู้ดำเนินการ</th><th>การทำรายการ</th><th>หมายเหตุ</th></tr></thead><tbody>{logs.map(log => <tr key={log.id}><td style={{ whiteSpace: 'nowrap' }}>{date(log.created_at, true)}</td><td>{log.name || 'ระบบ'}</td><td style={{ overflowWrap: 'anywhere' }}>{log.action}<p className="help-text">{log.entity_id}</p></td><td>{log.detail || '—'}</td></tr>)}</tbody></table></div> : <EmptyState />}</>;
    }
    notFound();
}
