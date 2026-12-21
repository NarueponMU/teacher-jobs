import Link from 'next/link';
import { UsersRound, School, BriefcaseBusiness, FileText, ShieldCheck, ArrowRight } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { counts, listSchools } from '@/repositories';
import { query } from '@/lib/db';
import { PageHeading, StatCard, Badge, EmptyState } from '@/components/ui';
import { date } from '@/lib/format';
export default async function Admin() {
    await requireUser('ADMIN');
    const [data, schools, logs] = await Promise.all([counts(), listSchools(false), query<{
            action: string;
            created_at: string;
            name: string;
        }>('SELECT a.action,a.created_at,u.name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 8')]);
    const pending = schools.filter(s => s.verification === 'PENDING');
    return <><PageHeading eyebrow="A TRUSTED SPACE FOR EDUCATION" title="ภาพรวมแพลตฟอร์ม" description="ตรวจสอบคุณภาพและความน่าเชื่อถือของพื้นที่การรับสมัคร"/><div className="stats-grid"><StatCard label="บัญชีผู้ใช้งาน" value={data.users} icon={<UsersRound size={19}/>}/><StatCard label="โรงเรียนทั้งหมด" value={data.schools} icon={<School size={19}/>}/><StatCard label="ประกาศงานทั้งหมด" value={data.job_posts} icon={<BriefcaseBusiness size={19}/>}/><StatCard label="ใบสมัครทั้งหมด" value={data.applications} icon={<FileText size={19}/>}/></div><div className="dashboard-grid"><section className="panel"><div className="panel-heading"><h2><ShieldCheck size={18}/> โรงเรียนรอตรวจสอบ</h2><Badge tone="cream">{pending.length} แห่ง</Badge></div>{pending.length ? pending.map(s => <Link className="application-mini" href="/admin/schools" key={s.id}><div><h3>{s.name}</h3><p>{s.school_type} · {s.province}</p></div><ArrowRight size={16}/></Link>) : <EmptyState title="ตรวจสอบครบแล้ว" description="ไม่มีโรงเรียนรออนุมัติในขณะนี้"/>}<Link className="text-link" href="/admin/schools" style={{ fontSize: 11, marginTop: 20 }}>จัดการโรงเรียน<ArrowRight size={14}/></Link></section><section className="panel"><div className="panel-heading"><h2>กิจกรรมล่าสุด</h2></div><ol className="timeline">{logs.map((log, i) => <li key={i}><span style={{ fontSize: 10, overflowWrap: 'anywhere' }}>{log.action}</span><small>{log.name} · {date(log.created_at, true)}</small></li>)}</ol></section></div></>;
}
