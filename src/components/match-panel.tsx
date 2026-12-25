import { CheckCircle2, Info, Sparkles } from 'lucide-react';
import type { Profile, JobView } from '@/lib/types';
import { matchJob } from '@/services/matching';
import { ButtonLink } from './ui';
export function MatchPanel({ profile, job, title = 'งานนี้เหมาะกับคุณแค่ไหน?' }: {
    profile: Profile | null;
    job: JobView;
    title?: string;
}) { const match = matchJob(profile, job); return <section className="panel match-panel"><h3><Sparkles size={17}/> {title}</h3>{match ? <><div className="match-big"><strong>{match.score}<small style={{ fontSize: 18 }}>%</small></strong><p>คะแนนความสอดคล้อง<br />ข้อมูลพร้อมประเมิน {match.coverage}%</p></div><div className="match-bar"><span style={{ width: match.score + '%' }}/></div>{match.criteria.map(c => <div className="match-row" key={c.key}><span className={!c.known ? 'unknown' : ''}>{c.points === c.weight ? <CheckCircle2 size={12}/> : <Info size={12}/>} {c.label}{!c.known ? ' (ยังไม่มีข้อมูล)' : ''}</span><b>{c.points}/{c.weight}</b></div>)}{match.gaps.length > 0 && <div className="notice error" style={{ padding: 12, marginTop: 18, marginBottom: 12 }}><p>{match.gaps.join(' · ')}</p></div>}<p className="help-text">คะแนนใช้ประกอบการตัดสินใจ ไม่ใช่การยืนยันว่าผ่านคุณสมบัติ และไม่มีการคัดออกอัตโนมัติ</p></> : <><p className="muted" style={{ fontSize: 12, margin: '14px 0' }}>บอกเราเกี่ยวกับความถนัดและประสบการณ์ เพื่อดูคะแนนพร้อมเหตุผลที่อธิบายได้</p><ButtonLink href={`/teacher/profile?${new URLSearchParams({ next: `/jobs/${job.id}/apply` })}`} variant="secondary" className="full">สร้างโปรไฟล์ของคุณ</ButtonLink></>}</section>; }
