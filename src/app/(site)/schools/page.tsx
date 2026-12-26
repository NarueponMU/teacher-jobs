import { listOpenings, listSchools, getSubjects } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { ButtonLink } from '@/components/ui';
import { EmptyResults, LiveCount, LiveItem, LiveSearchBar, LiveSearchProvider, NoMatches, ResultsRegion } from '@/components/live-search';
import { FoundProfileArt, MissingNoteArt } from '@/components/paper-art';
import { ActiveSchoolFilters, SchoolFilterBar, SchoolTypeTabs } from '@/components/school-filters';
import { SchoolHouse } from '@/components/school-house';
import { listOf, searchParamsOf, waysToTry } from '@/lib/job-search';
import { correctedQuery } from '@/lib/search-terms';
import { schoolFacets, schoolTexts, searchSchools } from '@/lib/schools';
import type { SchoolFilters } from '@/lib/schools';
import { menuFor } from '@/lib/navigation';
import { currentUser } from '@/lib/session';
import { provinces, schoolTypes } from '@/messages/th';

export const metadata = { title: 'ค้นหาโรงเรียน' };

export default async function Schools({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const params = searchParamsOf(await searchParams);
    const filters: SchoolFilters = params;
    const [user, schools, openings, subjects] = await Promise.all([currentUser(), listSchools(), listOpenings(), getSubjects()]);
    const bySchool = Map.groupBy(openings, opening => opening.school_id);
    const all = schools.map(school => ({ school, openings: bySchool.get(school.id) ?? [] }));
    // What is chosen stays on offer when nobody has it any more, so it can be let go.
    const types = schoolTypes.filter(type => schools.some(school => school.school_type === type) || listOf(filters.type).includes(type));
    const hiring = Map.groupBy(openings, opening => opening.subject_id);
    const offered = subjects.filter(({ id }) => hiring.has(id) || listOf(filters.subject).includes(id))
        .sort((a, b) => (hiring.get(b.id)?.length ?? 0) - (hiring.get(a.id)?.length ?? 0));
    const facets = schoolFacets(all, filters, offered.map(subject => subject.id));
    const found = searchSchools(all, filters);
    const query = filters.q?.trim();
    const corrected = found.length ? undefined : correctedQuery(query ?? '', schools.flatMap(schoolTexts));
    // Here the type of school goes by `type`, which in a job search is the kind of employment.
    const ways = found.length ? [] : waysToTry({ ...filters, q: query, type: undefined, schoolType: filters.type }, corrected)
        .map(({ label, changes }) => ({ label, changes: 'schoolType' in changes ? { ...changes, type: '' } : changes }))
        .map(way => ({ ...way, count: searchSchools(all, { ...filters, ...way.changes }).length })).filter(way => way.count > 0);

    return <PublicLayout>
        <LiveSearchProvider params={params}>
            <section className="job-search-hero has-tabs">
                <div className="container">
                    <div className="hero-search">
                        <h1>ค้นหาโรงเรียน</h1>
                        <LiveSearchBar action="/schools" label="ค้นหาโรงเรียน" queryLabel="ชื่อโรงเรียนหรือพื้นที่" placeholder="ชื่อโรงเรียน อำเภอ หรือจังหวัด" provinces={provinces}/>
                    </div>
                    {all.length > 0 && <SchoolTypeTabs types={types} facets={facets}/>}
                </div>
            </section>
            {all.length > 0 && <SchoolFilterBar subjects={offered} facets={facets} total={found.length}/>}
            <div className="container job-search-results">
                <ResultsRegion labelledBy="school-results-title">
                    <div className="results-toolbar">
                        <h2 id="school-results-title" tabIndex={-1}>พบ <LiveCount value={found.length}/> โรงเรียน<span className="nowrap">ที่ผ่านการยืนยัน</span></h2>
                        {query && <p className="results-subtitle">สำหรับ “<mark>{query}</mark>”</p>}
                        <ActiveSchoolFilters subjects={subjects}/>
                    </div>
                    <p className="sr-only" role="status">{`พบ ${found.length} โรงเรียน${query ? ` สำหรับ ${query}` : ''}`}</p>
                    {found.length ? <div className="house-grid">
                        {found.map((entry, index) => <LiveItem key={entry.school.id} index={index}><SchoolHouse {...entry} filters={filters}/></LiveItem>)}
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
