import Link from 'next/link';
import { CircleDollarSign, Sparkles } from 'lucide-react';
import { currentUser } from '@/lib/session';
import { countJobs, listJobs, getProfile, getSavedIds, getSubjects, openSubjects } from '@/repositories';
import type { JobFilters } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { ButtonLink, JobCard } from '@/components/ui';
import { FoundProfileArt, MissingNoteArt } from '@/components/paper-art';
import { SearchFilters, ActiveJobFilters, SortSelect } from '@/components/search-filters';
import { EmptyResults, LiveSearchProvider, LiveCount, LiveItem, LiveSearchBar, NoMatches, ResultsNote, ResultsRegion, SearchLink } from '@/components/live-search';
import { searchName } from '@/lib/job-search';
import { signInHref } from '@/lib/sign-in';
import { money } from '@/lib/format';
import { matchJob } from '@/services/matching';
import { searchHelp } from '@/services/search-help';
import { provinces } from '@/messages/th';

export const metadata = { title: 'ค้นหางานครู' };

export default async function Jobs({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const raw = await searchParams;
    const params = Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === 'string')) as Record<string, string>;
    const filters = params as JobFilters;
    const user = await currentUser();
    const [all, subjects, popular, profile, saved] = await Promise.all([
        listJobs(filters),
        getSubjects(),
        openSubjects(4),
        user?.role === 'TEACHER' ? getProfile(user.id) : null,
        user?.role === 'TEACHER' ? getSavedIds(user.id) : [] as string[],
    ]);
    if (filters.sort === 'recommended' && profile)
        all.sort((a, b) => (matchJob(profile, b)?.score ?? 0) - (matchJob(profile, a)?.score ?? 0));
    const pages = Math.max(1, Math.ceil(all.length / 8));
    const page = Math.min(Math.max(Number(params.page) || 1, 1), pages);
    const jobs = all.slice((page - 1) * 8, page * 8);
    const query = filters.q?.trim();
    const help = all.length ? null : await searchHelp(filters);
    // A job that starts lower or states no salary may still pay enough, so say how many the salary filter leaves out.
    const [starting, reaching] = all.length && filters.salary && !filters.mayPay ? await countJobs([filters, { ...filters, mayPay: '1' }]) : [0, 0];

    return <PublicLayout>
        <LiveSearchProvider params={params}>
            <section className="job-search-hero">
                <div className="container">
                    <h1>ค้นหางานครู</h1>
                    <LiveSearchBar action="/jobs" label="ค้นหางาน" queryLabel="คำค้น" placeholder="ตำแหน่ง กลุ่มสาระ หรือชื่อโรงเรียน"
                        provinces={provinces} popular={popular.map(searchName)}/>
                </div>
            </section>
            <div className="container search-layout job-search-layout">
                <SearchFilters subjects={subjects} total={all.length}/>
                <ResultsRegion labelledBy="job-results-title">
                    <div className="results-toolbar">
                        <div>
                            <h2 id="job-results-title" tabIndex={-1}>พบ <LiveCount value={all.length}/> ตำแหน่งงาน</h2>
                            {query && <p className="results-subtitle">สำหรับ “<mark>{query}</mark>”</p>}
                        </div>
                        <SortSelect/>
                    </div>
                    <p className="sr-only" role="status">{`พบ ${all.length} ตำแหน่งงาน${query ? ` สำหรับ ${query}` : ''}`}</p>
                    <ActiveJobFilters subjects={subjects}/>
                    {reaching > starting && <ResultsNote icon={<CircleDollarSign size={20} aria-hidden="true"/>}
                        action={<SearchLink changes={{ mayPay: '1' }} className="btn btn-secondary small">แสดงด้วย</SearchLink>}>
                        อีก <b>{(reaching - starting).toLocaleString('th-TH')} ตำแหน่ง</b> <span className="nowrap">อาจได้ถึง {money(Number(filters.salary))} บาท</span> <span className="nowrap">แต่เริ่มต่ำกว่านั้น</span><wbr/><span className="nowrap">หรือตามตกลง</span>
                    </ResultsNote>}
                    {jobs.length > 0 && filters.sort === 'recommended' && !profile?.subject_id && <ResultsNote icon={<Sparkles size={20} aria-hidden="true"/>}
                        action={profile ? <ButtonLink href="/teacher/profile" variant="secondary" className="small">ไปที่โปรไฟล์</ButtonLink>
                            : !user && <ButtonLink href={signInHref('/login', '/jobs?' + new URLSearchParams(params))} variant="secondary" className="small">เข้าสู่ระบบ</ButtonLink>}>
                        {profile ? 'กรอกกลุ่มสาระและประวัติในโปรไฟล์ เพื่อให้ลำดับตรงกับคุณมากขึ้น'
                            : <>การเรียงตามความเหมาะสมใช้โปรไฟล์ของบัญชีคุณครู <span className="nowrap">ตอนนี้เรียงตามประกาศล่าสุด</span></>}
                    </ResultsNote>}
                    {jobs.length ? <div className="jobs-grid">
                        {jobs.map((job, index) => <LiveItem key={job.id} index={index}>
                            <JobCard job={job} profile={profile} loggedIn={user?.role === 'TEACHER'} saved={saved.includes(job.id)} highlight={query}/>
                        </LiveItem>)}
                    </div> : help?.total ? <NoMatches art={<MissingNoteArt/>} query={query} noun="งาน" unit="ตำแหน่ง" {...help}/>
                        : <EmptyResults art={<FoundProfileArt/>} title="ยังไม่มีประกาศที่เปิดรับในตอนนี้">
                            <p>{user?.role === 'TEACHER' || !user ? 'สร้างโปรไฟล์แล้วอนุญาตให้ค้นพบ โรงเรียนที่ผ่านการยืนยันจะเห็นความเชี่ยวชาญและจังหวัดของคุณระหว่างรอประกาศใหม่' : 'ประกาศใหม่จากโรงเรียนที่ผ่านการยืนยันจะแสดงที่นี่'}</p>
                            <div className="job-empty-actions">
                                {user?.role === 'TEACHER' ? <ButtonLink href="/teacher/profile">ไปที่โปรไฟล์ของฉัน</ButtonLink> : !user && <ButtonLink href="/register">สร้างโปรไฟล์ครู</ButtonLink>}
                                {!user && <Link href="/for-schools" className="text-link">ลงประกาศสำหรับโรงเรียน</Link>}
                            </div>
                        </EmptyResults>}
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
