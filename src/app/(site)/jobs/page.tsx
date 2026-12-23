import Link from 'next/link';
import { currentUser } from '@/lib/session';
import { listJobs, getProfile, getSavedIds, getSubjects } from '@/repositories';
import type { JobFilters } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { JobCard } from '@/components/ui';
import { SearchFilters, ActiveJobFilters, SortSelect } from '@/components/search-filters';
import { LiveSearchProvider, LiveCount, LiveItem, LiveSearchBar, ResultsRegion, SearchEmptyState } from '@/components/live-search';
import { filterKeys } from '@/lib/job-search';
import { matchJob } from '@/services/matching';
import { popularSearches, provinces } from '@/messages/th';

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
    const query = filters.q?.trim();
    const filtered = filterKeys.some(key => params[key]);

    return <PublicLayout>
        <LiveSearchProvider params={params}>
            <section className="job-search-hero">
                <div className="container">
                    <h1>ค้นหางานครู</h1>
                    <LiveSearchBar action="/jobs" label="ค้นหางาน" queryLabel="คำค้น" placeholder="ตำแหน่ง กลุ่มสาระ หรือชื่อโรงเรียน"
                        provinces={provinces} popular={popularSearches}/>
                </div>
            </section>
            <div className="container search-layout job-search-layout">
                <SearchFilters subjects={subjects} total={all.length}/>
                <ResultsRegion labelledBy="job-results-title">
                    <div className="results-toolbar">
                        <div>
                            <h2 id="job-results-title">พบ <LiveCount value={all.length}/> ตำแหน่งงาน</h2>
                            {query && <p className="results-subtitle">สำหรับ “<mark>{query}</mark>”</p>}
                        </div>
                        <SortSelect/>
                    </div>
                    <p className="sr-only" role="status">{`พบ ${all.length} ตำแหน่งงาน${query ? ` สำหรับ ${query}` : ''}`}</p>
                    <ActiveJobFilters subjects={subjects}/>
                    {filters.sort === 'recommended' && !profile && <div className="notice info"><p>เข้าสู่ระบบและสร้างโปรไฟล์ เพื่อเรียงตามคะแนนที่ตรงกับคุณ ตอนนี้เรียงตามประกาศล่าสุด</p></div>}
                    {filters.sort === 'recommended' && profile && !profile.subject_id && <div className="notice info"><p>กรอกกลุ่มสาระและประวัติในโปรไฟล์ เพื่อให้คะแนนสะท้อนความเหมาะสมได้มากขึ้น <Link href="/teacher/profile" className="text-link">ไปที่โปรไฟล์</Link></p></div>}
                    {jobs.length ? <div className="jobs-grid">
                        {jobs.map((job, index) => <LiveItem key={job.id} index={index}>
                            <JobCard job={job} profile={profile} loggedIn={user?.role === 'TEACHER'} saved={saved.includes(job.id)} highlight={query}/>
                        </LiveItem>)}
                    </div> : <SearchEmptyState query={query} filtered={filtered}/>}
                    {pages > 1 && <nav className="pagination" aria-label="หน้าผลการค้นหา">
                        {Array.from({ length: pages }, (_, index) => <Link key={index}
                            aria-current={page === index + 1 ? 'page' : undefined} className={page === index + 1 ? 'active' : ''}
                            href={'/jobs?' + new URLSearchParams({ ...params, page: String(index + 1) })}>{index + 1}</Link>)}
                    </nav>}
                </ResultsRegion>
            </div>
        </LiveSearchProvider>
    </PublicLayout>;
}
