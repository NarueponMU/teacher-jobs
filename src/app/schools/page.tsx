import { currentUser } from '@/lib/session';
import { listSchools, listJobs } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { SchoolCard } from '@/components/ui';
import { LiveCount, LiveItem, LiveSearchBar, LiveSearchProvider, ResultsRegion } from '@/components/live-search';
import { SchoolEmptyState, SchoolTypeChips } from '@/components/school-search';
import { openingsBySchool, schoolFilterKeys } from '@/lib/schools';
import { provinces, schoolTypes } from '@/messages/th';

export const metadata = { title: 'ค้นหาโรงเรียน' };

const filterTypes = schoolTypes.filter(type => type !== 'อื่น ๆ');

export default async function Schools({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const raw = await searchParams;
    const params = Object.fromEntries(Object.entries(raw).filter(([, value]) => typeof value === 'string')) as Record<string, string>;
    const user = await currentUser();
    const [all, jobs] = await Promise.all([listSchools(), listJobs()]);
    const query = params.q?.trim();
    const needle = query?.toLocaleLowerCase('th');
    const schools = all.filter(school => (!needle || school.name.toLocaleLowerCase('th').includes(needle))
        && (!params.province || school.province === params.province)
        && (!params.type || school.school_type === params.type));
    const openings = openingsBySchool(jobs);
    const filtered = schoolFilterKeys.some(key => params[key]);

    return <PublicLayout user={user}>
        <LiveSearchProvider params={params}>
            <section className="job-search-hero">
                <div className="container">
                    <h1>ค้นหาโรงเรียน</h1>
                    <p className="search-hero-lede">สำรวจโรงเรียน วัฒนธรรมการทำงาน และ<span className="nowrap">ตำแหน่งที่กำลังเปิดรับ</span></p>
                    <LiveSearchBar action="/schools" label="ค้นหาโรงเรียน" queryLabel="ชื่อโรงเรียน" placeholder="พิมพ์ชื่อโรงเรียน"
                        provinces={provinces}>
                        <SchoolTypeChips types={filterTypes}/>
                    </LiveSearchBar>
                </div>
            </section>
            <div className="container school-search-layout">
                <ResultsRegion labelledBy="school-results-title" className="school-results">
                    <div className="results-toolbar">
                        <div>
                            <h2 id="school-results-title">พบ <LiveCount value={schools.length}/> โรงเรียนที่ผ่านการยืนยัน</h2>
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
                    </div> : <SchoolEmptyState query={query} filtered={filtered}/>}
                </ResultsRegion>
            </div>
        </LiveSearchProvider>
    </PublicLayout>;
}
