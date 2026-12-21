import { Search, MapPin } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { listJobs, getProfile, getSavedIds, getSubjects } from '@/repositories';
import type { JobFilters } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { JobCard, EmptyState } from '@/components/ui';
import { SearchFilters, ActiveJobFilters, SortSelect } from '@/components/search-filters';
import { matchJob } from '@/services/matching';
import { provinces } from '@/messages/th';
import Link from 'next/link';
export const metadata = { title: 'ค้นหางานครู' };
export default async function Jobs({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const raw = await searchParams;
    const params = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
    const filters = params as JobFilters;
    const user = await currentUser();
    const [all, subjects, profile, saved] = await Promise.all([listJobs(filters), getSubjects(), user?.role === 'TEACHER' ? getProfile(user.id) : null, user?.role === 'TEACHER' ? getSavedIds(user.id) : [] as string[]]);
    if (filters.sort === 'recommended' && profile)
        all.sort((a, b) => (matchJob(profile, b)?.score ?? 0) - (matchJob(profile, a)?.score ?? 0));
    const pages = Math.max(1, Math.ceil(all.length / 8));
    const page = Math.min(Math.max(Number(params.page) || 1, 1), pages);
    const jobs = all.slice((page - 1) * 8, page * 8);
    return <PublicLayout user={user}><section className="page-hero"><div className="container"><h1>ค้นหางานครู</h1><p className="muted">เลือกกลุ่มสาระและพื้นที่ที่สนใจ ให้ความถนัดของคุณได้เติบโต</p><form className="search-box" action="/jobs" role="search" aria-label="ค้นหางานครู">{Object.entries(params).filter(([key, value]) => value && !['q', 'province', 'page'].includes(key)).map(([key, value]) => <input key={key} type="hidden" name={key} value={value}/>)}<div className="search-field"><Search size={20}/><div className="field-wrap"><label htmlFor="search-q">ตำแหน่งงาน กลุ่มสาระ หรือโรงเรียน</label><input id="search-q" name="q" defaultValue={filters.q} placeholder="ลองค้นหา ‘ครูคณิตศาสตร์’" maxLength={150}/></div></div><div className="search-divider"/><div className="search-field"><MapPin size={20}/><div className="field-wrap"><label htmlFor="search-province">พื้นที่ที่อยากทำงาน</label><select id="search-province" key={filters.province} name="province" defaultValue={filters.province || ''}><option value="">ทุกจังหวัด</option>{provinces.map(p => <option key={p}>{p}</option>)}</select></div></div><button type="submit" className="btn"><Search size={16}/>ค้นหางาน</button></form></div></section><div className="container search-layout"><SearchFilters subjects={subjects} filters={filters}/><section className="search-results"><div className="results-toolbar"><div><h2>พบ {all.length} ตำแหน่งงาน</h2><p className="results-subtitle">{filters.q ? `ผลการค้นหา “${filters.q}”` : 'โอกาสจากโรงเรียนที่ผ่านการยืนยัน'}</p></div><SortSelect value={filters.sort || 'latest'} filters={params}/></div><ActiveJobFilters subjects={subjects} filters={filters}/>{filters.sort === 'recommended' && !profile && <div className="notice info"><p>เข้าสู่ระบบและสร้างโปรไฟล์ เพื่อเรียงตามคะแนนที่ตรงกับคุณ ตอนนี้เรียงตามประกาศล่าสุด</p></div>}{jobs.length ? <div className="jobs-grid">{jobs.map(job => <JobCard key={job.id} job={job} profile={profile} loggedIn={user?.role === 'TEACHER'} saved={saved.includes(job.id)}/>)}</div> : <EmptyState title="ยังไม่พบงานตามเงื่อนไขนี้" description="ลองเลือกพื้นที่ใกล้เคียง หรือลดตัวกรองบางรายการ" href="/jobs" label="ดูงานทั้งหมด"/>}{pages > 1 && <nav className="pagination" aria-label="หน้าผลการค้นหา">{Array.from({ length: pages }, (_, i) => <Link key={i} aria-current={page === i + 1 ? 'page' : undefined} className={page === i + 1 ? 'active' : ''} href={'/jobs?' + new URLSearchParams({ ...params, page: String(i + 1) })}>{i + 1}</Link>)}</nav>}</section></div></PublicLayout>;
}
