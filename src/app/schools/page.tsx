import { Search } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { listSchools, listJobs } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { SchoolCard, EmptyState } from '@/components/ui';
import { provinces } from '@/messages/th';
export const metadata = { title: 'ค้นหาโรงเรียน' };
export default async function Schools({ searchParams }: {
    searchParams: Promise<{
        q?: string;
        province?: string;
    }>;
}) { const user = await currentUser(); const params = await searchParams; const [all, jobs] = await Promise.all([listSchools(), listJobs()]); const schools = all.filter(s => (!params.q || s.name.includes(params.q)) && (!params.province || s.province === params.province)); return <PublicLayout user={user}><section className="page-hero"><div className="container"><p className="eyebrow">FIND A PLACE TO BELONG</p><h1>ค้นหาโรงเรียน</h1><p className="muted">สำรวจโรงเรียน วัฒนธรรมการทำงาน และตำแหน่งที่กำลังเปิดรับ</p><form className="search-box" action="/schools" role="search" aria-label="ค้นหาโรงเรียน"><div className="search-field"><Search size={20}/><div className="field-wrap"><label htmlFor="school-q">ชื่อโรงเรียน</label><input id="school-q" name="q" defaultValue={params.q} placeholder="ค้นหาชื่อโรงเรียน" maxLength={150}/></div></div><div className="search-divider"/><div className="search-field"><div className="field-wrap"><label htmlFor="school-province">จังหวัด</label><select id="school-province" name="province" defaultValue={params.province || ''}><option value="">ทุกจังหวัด</option>{provinces.map(p => <option key={p}>{p}</option>)}</select></div></div><button className="btn" type="submit">ค้นหาโรงเรียน</button></form></div></section><section className="container directory-results"><h2>พบ {schools.length} โรงเรียนที่ผ่านการยืนยัน</h2>{schools.length ? <div className="schools-grid">{schools.map(s => <SchoolCard school={s} key={s.id} count={jobs.filter(j => j.school_id === s.id).length}/>)}</div> : <EmptyState title="ไม่พบโรงเรียนตามเงื่อนไขนี้" href="/schools" label="ดูโรงเรียนทั้งหมด"/>}</section></PublicLayout>; }
