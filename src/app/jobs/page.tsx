import { ChevronDown, MapPin, Search } from 'lucide-react';
import Link from 'next/link';
import { currentUser } from '@/lib/session';
import { listJobs, getProfile, getSavedIds, getSubjects } from '@/repositories';
import type { JobFilters } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { JobCard, EmptyState } from '@/components/ui';
import { SearchFilters, ActiveJobFilters, SortSelect } from '@/components/search-filters';
import { matchJob } from '@/services/matching';
import { provinces } from '@/messages/th';

export const metadata = { title: 'ค้นหางานครู' };

export default async function Jobs({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const raw = await searchParams;
    const params = Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === 'string')) as Record<string, string>;
    const filters = params as JobFilters;
    const user = await currentUser();
    const [all, subjects, profile, saved] = await Promise.all([
        listJobs(filters),
        getSubjects(),
        user?.role === 'TEACHER' ? getProfile(user.id) : null,
        user?.role === 'TEACHER' ? getSavedIds(user.id) : [] as string[],
    ]);
    if (filters.sort === 'recommended' && profile)
        all.sort((a, b) => (matchJob(profile, b)?.score ?? 0) - (matchJob(profile, a)?.score ?? 0));
    const pages = Math.max(1, Math.ceil(all.length / 8));
    const page = Math.min(Math.max(Number(params.page) || 1, 1), pages);
    const jobs = all.slice((page - 1) * 8, page * 8);

    return <PublicLayout user={user}>
        <section className="page-hero job-search-header">
            <div className="container">
                <h1>ค้นหางานครู</h1>
                <form className="job-search-form" action="/jobs" role="search" aria-label="ค้นหางานครู">
                    {Object.entries(params).filter(([key, value]) => value && !['q', 'province', 'page'].includes(key))
                        .map(([key, value]) => <input key={key} type="hidden" name={key} value={value}/>)}
                    <div className="job-search-control">
                        <label htmlFor="search-q">คำค้น</label>
                        <div className="job-control-input with-leading-icon">
                            <Search className="job-control-leading" size={18} aria-hidden="true"/>
                            <input id="search-q" key={filters.q} name="q" type="search" defaultValue={filters.q}
                                placeholder="ตำแหน่ง กลุ่มสาระ หรือชื่อโรงเรียน" maxLength={150}/>
                        </div>
                    </div>
                    <div className="job-search-control">
                        <label htmlFor="search-province">จังหวัด</label>
                        <div className="job-control-input with-leading-icon">
                            <MapPin className="job-control-leading" size={18} aria-hidden="true"/>
                            <select id="search-province" key={filters.province} name="province" defaultValue={filters.province || ''}>
                                <option value="">ทุกจังหวัด</option>
                                {provinces.map(province => <option key={province}>{province}</option>)}
                            </select>
                            <ChevronDown className="job-control-chevron" size={16} aria-hidden="true"/>
                        </div>
                    </div>
                    <button type="submit" className="btn">ค้นหางาน</button>
                </form>
            </div>
        </section>
        <div className="container search-layout job-search-layout">
            <SearchFilters subjects={subjects} filters={filters}/>
            <section className="search-results" aria-labelledby="job-results-title">
                <div className="results-toolbar">
                    <div>
                        <h2 id="job-results-title">พบ {all.length} ตำแหน่งงาน</h2>
                        {filters.q && <p className="results-subtitle">ผลการค้นหา “{filters.q}”</p>}
                    </div>
                    <SortSelect value={filters.sort || 'latest'} filters={params}/>
                </div>
                <ActiveJobFilters subjects={subjects} filters={filters}/>
                {filters.sort === 'recommended' && !profile && <div className="notice info"><p>เข้าสู่ระบบและสร้างโปรไฟล์ เพื่อเรียงตามคะแนนที่ตรงกับคุณ ตอนนี้เรียงตามประกาศล่าสุด</p></div>}
                {jobs.length ? <div className="jobs-grid">
                    {jobs.map(job => <JobCard key={job.id} job={job} profile={profile} loggedIn={user?.role === 'TEACHER'} saved={saved.includes(job.id)}/>)}
                </div> : <EmptyState title="ยังไม่พบงานตามเงื่อนไขนี้" description="ลองเลือกพื้นที่ใกล้เคียง หรือลดตัวกรองบางรายการ" href="/jobs" label="ดูงานทั้งหมด"/>}
                {pages > 1 && <nav className="pagination" aria-label="หน้าผลการค้นหา">
                    {Array.from({ length: pages }, (_, index) => <Link key={index}
                        aria-current={page === index + 1 ? 'page' : undefined} className={page === index + 1 ? 'active' : ''}
                        href={'/jobs?' + new URLSearchParams({ ...params, page: String(index + 1) })}>{index + 1}</Link>)}
                </nav>}
            </section>
        </div>
    </PublicLayout>;
}
