'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LayoutGrid, List, Sparkles, ArrowRight } from 'lucide-react';
import type { ApplicationStatus } from '@/lib/types';
import { applicationLabels } from '@/messages/th';
import { date } from '@/lib/format';
import { Badge, EmptyState } from './ui';
export interface ApplicantRow {
    id: string;
    teacher_name: string;
    job_id: string;
    job_title: string;
    status: ApplicationStatus;
    score: number;
    gaps: string[];
    created_at: string;
}
export function ApplicantBoard({ rows, jobs, initialStatus = '' }: {
    initialStatus?: string;
    rows: ApplicantRow[];
    jobs: {
        id: string;
        title: string;
    }[];
}) { const [view, setView] = useState('table'); const [keyword, setKeyword] = useState(''); const [job, setJob] = useState(''); const [status, setStatus] = useState(initialStatus); const [sort, setSort] = useState('latest'); const filtered = useMemo(() => rows.filter(r => (!keyword || r.teacher_name.includes(keyword) || r.job_title.includes(keyword)) && (!job || r.job_id === job) && (!status || r.status === status)).sort((a, b) => sort === 'score' ? b.score - a.score : b.created_at.localeCompare(a.created_at)), [rows, keyword, job, status, sort]); const groups = [{ label: 'ใบสมัครใหม่', statuses: ['SUBMITTED'] }, { label: 'คัดกรองและพิจารณา', statuses: ['UNDER_REVIEW', 'SHORTLISTED'] }, { label: 'สัมภาษณ์', statuses: ['INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED'] }, { label: 'ข้อเสนอและการจ้าง', statuses: ['OFFERED', 'HIRED'] }, { label: 'สิ้นสุดการพิจารณา', statuses: ['REJECTED', 'WITHDRAWN', 'OFFER_DECLINED'] }]; if (!rows.length) return <EmptyState title="ยังไม่มีผู้สมัคร" description="เมื่อคุณครูสมัครเข้ามา เราจะแจ้งที่กระดิ่ง และรายชื่อจะอยู่ตรงนี้" href="/school/jobs" label="ดูประกาศงาน"/>; return <><div className="toolbar"><div className="toolbar-group"><input aria-label="ค้นหาชื่อผู้สมัคร" value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="ค้นหาชื่อผู้สมัคร / ตำแหน่ง"/><select aria-label="กรองตำแหน่งงาน" value={job} onChange={e => setJob(e.target.value)}><option value="">ทุกตำแหน่ง</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}</select><select aria-label="กรองสถานะ" value={status} onChange={e => setStatus(e.target.value)}><option value="">ทุกสถานะ</option>{Object.entries(applicationLabels).map(([v, t]) => <option value={v} key={v}>{t}</option>)}</select></div><div className="toolbar-group"><select aria-label="เรียงผู้สมัคร" value={sort} onChange={e => setSort(e.target.value)}><option value="latest">สมัครล่าสุด</option><option value="score">คะแนนตรงมากที่สุด</option></select><div className="view-toggle"><button aria-label="แสดงแบบตาราง" aria-pressed={view === 'table'} className={view === 'table' ? 'active' : ''} onClick={() => setView('table')}><List size={17}/></button><button aria-label="แสดงแบบคัมบัง" aria-pressed={view === 'kanban'} className={view === 'kanban' ? 'active' : ''} onClick={() => setView('kanban')}><LayoutGrid size={17}/></button></div></div></div><p className="summary-note">{filtered.length} ใบสมัคร · คะแนนเป็นข้อมูลประกอบ ไม่มีการคัดออกอัตโนมัติ เปิดใบสมัครเพื่อดำเนินการตามขั้นตอน</p>{!filtered.length ? <EmptyState title="ยังไม่พบผู้สมัครตามเงื่อนไข" description="ลองเปลี่ยนตัวกรอง หรือรอใบสมัครจากคุณครู"/> : view === 'table' ? <div className="table-wrap"><table><thead><tr><th>ผู้สมัคร / ตำแหน่ง</th><th>คะแนนจับคู่</th><th>สถานะ</th><th>สมัครเมื่อ</th><th /></tr></thead><tbody>{filtered.map(r => <tr key={r.id}><td><h3>{r.teacher_name}</h3><p className="muted">{r.job_title}</p></td><td><span className="match-score"><Sparkles size={13}/> {r.score}%</span>{r.gaps.length > 0 && <p className="help-text">ตรวจสอบคุณสมบัติ</p>}</td><td><Badge tone="cream">{applicationLabels[r.status]}</Badge></td><td>{date(r.created_at)}</td><td><Link className="text-link" href={'/school/applicants/' + r.id}>เปิดใบสมัคร<ArrowRight size={13}/></Link></td></tr>)}</tbody></table></div> : <div className="kanban">{groups.map(group => <section className="kanban-column" key={group.label}><h2>{group.label}<span>{filtered.filter(r => group.statuses.includes(r.status)).length}</span></h2>{filtered.filter(r => group.statuses.includes(r.status)).map(r => <Link key={r.id} className="kanban-card" href={'/school/applicants/' + r.id}><h3>{r.teacher_name}</h3><p>{r.job_title}</p><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><Badge tone="cream">{applicationLabels[r.status]}</Badge><span className="match-score" style={{ fontSize: 10 }}>{r.score}%</span></div></Link>)}</section>)}</div>}</>; }
