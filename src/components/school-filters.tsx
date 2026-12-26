'use client';
import type { Subject } from '@/lib/types';
import type { SchoolFacets } from '@/lib/schools';
import { levels } from '@/messages/th';
import { listOf, searchName } from '@/lib/job-search';
import { ActiveFilters, chosenNames, FilterBar, FilterCheckbox, FilterOptions, FilterPanel, FilterRail, FilterSwitch, SortSelect } from './filter-parts';
import { SearchLink, useLiveSearch } from './live-search';
import { placeAndSubjects, shortName } from './search-filters';
import { SubjectIcon } from './subject-icon';

type Subjects = readonly Pick<Subject, 'id' | 'name'>[];
const filtersOnBar = ['subject', 'level', 'hiring'] as const;
const orders = [['openings', 'เปิดรับมากสุด'], ['closing', 'ใกล้ปิดรับ'], ['name', 'ชื่อ ก–ฮ']] as const;
const HIRING = { name: 'hiring', value: 'now', label: 'กำลังเปิดรับ' } as const;

/** The flag that is up on a school that is hiring, and here on the kinds chosen. */
const Flag = () => <svg className="flag" viewBox="0 0 24 28" aria-hidden="true">
    <path d="M2 2v26" stroke="#e8dfca" strokeWidth="2.5" strokeLinecap="round"/><path d="M3 3C9 0 14 6 22 3V14C14 17 9 11 3 14Z" fill="#f4b942"/>
</svg>;

/** The kinds of school as a street of roofs on the foot of the board. */
export function SchoolTypeTabs({ types, facets }: { types: readonly string[]; facets: SchoolFacets }) {
    const { params } = useLiveSearch();
    return <FilterRail name="type" legend="ประเภทโรงเรียน" submit="ดูประเภทที่เลือก" action="/schools" className="type-tabs">
        <li><Flag/><SearchLink changes={{ type: '' }} className="subject-tab type-tab is-all" current={!listOf(params.type).length}>
            <span>ทุกประเภท</span><b>{facets.anyType}<span className="sr-only"> แห่ง</span></b>
        </SearchLink></li>
        {types.map(type => <li key={type} data-kind={shortName(type)}>
            <Flag/>
            <label className="subject-tab type-tab">
                <FilterCheckbox name="type" value={type} count={facets.type[type] ?? 0}/>
                <span>{shortName(type)}</span><b>{facets.type[type] ?? 0}<span className="sr-only"> แห่ง</span></b>
            </label>
        </li>)}
    </FilterRail>;
}

/** What the schools are hiring for, and whether they are. */
export function SchoolFilterBar({ subjects, facets, total }: { subjects: Subjects; facets: SchoolFacets; total: number }) {
    const { params } = useLiveSearch();
    const subjectName = (id: string) => searchName(subjects.find(subject => subject.id === id)?.name ?? id);
    const subjectOptions = <FilterOptions name="subject" label="วิชาที่เปิดรับ" unit="แห่ง"
        options={subjects.map(({ id }) => ({ value: id, label: subjectName(id), count: facets.subject[id] ?? 0, subject: id, icon: <SubjectIcon id={id}/> }))}/>;
    const levelOptions = <FilterOptions name="level" label="ระดับชั้น" unit="แห่ง" options={levels.map(level => ({ value: level, label: level, count: facets.level[level] ?? 0 }))}/>;
    const hiring = <FilterSwitch {...HIRING} count={facets.hiring}/>;
    return <FilterBar id="school" action="/schools" keys={filtersOnBar} done={`ดู ${total.toLocaleString('th-TH')} โรงเรียน`}
        sort={<SortSelect id="school" action="/schools" orders={orders}/>}
        sheet={<>
            {subjects.length > 0 && subjectOptions}
            {levelOptions}
            <fieldset className="filter-group"><legend>สถานะ</legend><div className="filter-options">{hiring}</div></fieldset>
        </>}>
        {subjects.length > 0 && <FilterPanel label="วิชาที่เปิดรับ" chosen={chosenNames(params.subject, subjectName)} wide={subjects.length > 6}>{subjectOptions}</FilterPanel>}
        <FilterPanel label="ระดับชั้น" chosen={chosenNames(params.level, shortName)}>{levelOptions}</FilterPanel>
        {hiring}
    </FilterBar>;
}

export function ActiveSchoolFilters({ subjects }: { subjects: Subjects }) {
    const { params } = useLiveSearch();
    return <ActiveFilters filters={[
        ...listOf(params.type).map(type => ({ key: 'type', value: type, label: shortName(type), full: type, kind: shortName(type) })),
        ...placeAndSubjects(params, subjects),
        ...listOf(params.level).map(level => ({ key: 'level', value: level, label: level })),
        ...params.hiring === HIRING.value ? [{ key: HIRING.name, value: HIRING.value, label: HIRING.label }] : [],
    ]}/>;
}
