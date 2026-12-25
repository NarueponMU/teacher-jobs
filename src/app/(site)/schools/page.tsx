import { listSchools, listJobs } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { ButtonLink, SchoolCard } from '@/components/ui';
import { EmptyResults, LiveCount, LiveItem, LiveSearchBar, LiveSearchProvider, NoMatches, ResultsRegion } from '@/components/live-search';
import { FoundProfileArt, MissingNoteArt } from '@/components/paper-art';
import { SchoolTypeChips } from '@/components/school-search';
import { waysToTry } from '@/lib/job-search';
import { correctedQuery } from '@/lib/search-terms';
import { matchesSchool, openingsBySchool, schoolTexts } from '@/lib/schools';
import { menuFor } from '@/lib/navigation';
import { currentUser } from '@/lib/session';
import { provinces, schoolTypes } from '@/messages/th';

export const metadata = { title: 'ค้นหาโรงเรียน' };

const filterTypes = schoolTypes.filter(type => type !== 'อื่น ๆ');

export default async function Schools({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const raw = await searchParams;
    const params = Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === 'string')) as Record<string, string>;
    const [user, all, jobs] = await Promise.all([currentUser(), listSchools(), listJobs()]);
    const query = params.q?.trim();
    const search = ({ q = '', province, type }: Record<string, string | undefined>) => all.filter(school => matchesSchool(school, q)
        && (!province || school.province === province)
        && (!type || school.school_type === type));
    const schools = search(params);
    const openings = openingsBySchool(jobs);
    const corrected = schools.length ? undefined : correctedQuery(query ?? '', all.flatMap(schoolTexts));
    const ways = schools.length ? [] : waysToTry({ q: query, province: params.province, schoolType: params.type }, corrected)
        .map(({ label, changes }) => ({ label, changes: 'schoolType' in changes ? { ...changes, type: '' } : changes }))
        .map(way => ({ ...way, count: search({ ...params, ...way.changes }).length })).filter(way => way.count > 0);

    return <PublicLayout>
        <LiveSearchProvider params={params}>
            <section className="job-search-hero">
                <div className="container">
                    <h1>ค้นหาโรงเรียน</h1>
                    <p className="search-hero-lede">สำรวจโรงเรียน วัฒนธรรมการทำงาน และ<span className="nowrap">ตำแหน่งที่กำลังเปิดรับ</span></p>
                    <LiveSearchBar action="/schools" label="ค้นหาโรงเรียน" queryLabel="ชื่อโรงเรียนหรือพื้นที่" placeholder="ชื่อโรงเรียน อำเภอ หรือจังหวัด"
                        provinces={provinces}>
                        <SchoolTypeChips types={filterTypes}/>
                    </LiveSearchBar>
                </div>
            </section>
            <div className="container school-search-layout">
                <ResultsRegion labelledBy="school-results-title" className="school-results">
                    <div className="results-toolbar">
                        <div>
                            <h2 id="school-results-title" tabIndex={-1}>พบ <LiveCount value={schools.length}/> โรงเรียนที่ผ่านการยืนยัน</h2>
                            {query && <p className="results-subtitle">สำหรับ “<mark>{query}</mark>”</p>}
                        </div>
                    </div>
                    <p className="sr-only" role="status">{`พบ ${schools.length} โรงเรียน${query ? ` สำหรับ ${query}` : ''}`}</p>
                    {schools.length ? <div className="schools-grid">
                        {schools.map((school, index) => {
                            const open = openings.get(school.id);
                            return <LiveItem key={school.id} index={index}>
                                <SchoolCard school={school} count={open?.count ?? 0} subjects={open?.subjects} highlight={query}/>
                            </LiveItem>;
                        })}
                    </div> : all.length ? <NoMatches art={<MissingNoteArt/>} query={query} noun="โรงเรียน" unit="แห่ง" ways={ways} total={all.length}
                        corrected={ways.some(way => way.changes.q === corrected) ? corrected : undefined}/>
                        : <EmptyResults art={<FoundProfileArt/>} title="ยังไม่มีโรงเรียนที่ผ่านการยืนยัน">
                            <p>โรงเรียนที่ทีมงานตรวจเอกสารแล้วจะแสดงที่นี่</p>
                            {!user && <div className="job-empty-actions"><ButtonLink href="/for-schools" variant="secondary">สำหรับโรงเรียน</ButtonLink></div>}
                            {user?.role === 'SCHOOL' && <div className="job-empty-actions"><ButtonLink href={menuFor(user.role).home} variant="secondary">{menuFor(user.role).homeLabel}</ButtonLink></div>}
                        </EmptyResults>}
                </ResultsRegion>
            </div>
        </LiveSearchProvider>
    </PublicLayout>;
}
