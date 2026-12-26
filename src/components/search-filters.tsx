'use client';
import { Check, LayoutGrid } from 'lucide-react';
import type { Subject } from '@/lib/types';
import type { JobFacets } from '@/services/job-facets';
import { levels, jobTypes, schoolTypes } from '@/messages/th';
import { listOf, searchName } from '@/lib/job-search';
import { money } from '@/lib/format';
import { ActiveFilters, chosenNames, FilterBar, FilterCheckbox, FilterOptions, FilterPanel, FilterRail, FilterSwitch, SortSelect } from './filter-parts';
import type { ActiveFilter } from './filter-parts';
import { SearchLink, useLiveSearch } from './live-search';
import { SalaryFilter } from './salary-filter';
import { SubjectIcon } from './subject-icon';

type ListKey = 'level' | 'type' | 'schoolType';
type SwitchKey = 'experience' | 'license';
/** Filters that take several of their options. */
const lists: Record<ListKey, { label: string; options: readonly string[] }> = {
    level: { label: 'ระดับชั้น', options: levels },
    type: { label: 'การจ้างงาน', options: jobTypes },
    schoolType: { label: 'ประเภทโรงเรียน', options: schoolTypes },
};
/** Filters that are on or off. */
const switches: readonly { key: SwitchKey; value: string; label: string }[] = [
    { key: 'experience', value: 'new', label: 'รับครูจบใหม่' },
    { key: 'license', value: 'no', label: 'ไม่บังคับใบอนุญาต' },
];
const filtersOnBar = ['level', 'salary', 'type', 'schoolType', 'experience', 'license'] as const;
const orders = [['latest', 'ประกาศล่าสุด'], ['recommended', 'ตรงกับฉันมากที่สุด'], ['salary', 'เงินเดือนสูงสุด'], ['closing', 'ใกล้หมดเขต']] as const;
const shortNames: Record<string, string> = { 'มัธยมศึกษาตอนต้น': 'ม.ต้น', 'มัธยมศึกษาตอนปลาย': 'ม.ปลาย' };
/** An option's name on a button that already says, or once said, what it filters. */
export const shortName = (option: string) => shortNames[option] ?? option.replace(/^โรงเรียน/, '');

/** The subjects as the dividers of a binder, standing on the edge of the results. */
export function SubjectTabs({ subjects, facets }: { subjects: readonly Pick<Subject, 'id' | 'name'>[]; facets: JobFacets }) {
    const { params } = useLiveSearch();
    return <FilterRail name="subject" legend="กลุ่มสาระ" submit="ดูกลุ่มสาระที่เลือก" action="/jobs">
        <li><SearchLink changes={{ subject: '' }} className="subject-tab is-all" current={!listOf(params.subject).length}>
            <LayoutGrid size={19} aria-hidden="true"/><span>ทุกวิชา</span><b>{facets.anySubject}<span className="sr-only"> งาน</span></b>
        </SearchLink></li>
        {subjects.map(({ id, name }) => <li key={id} data-subject={id}>
            <label className="subject-tab">
                <FilterCheckbox name="subject" value={id} count={facets.subject[id] ?? 0}/>
                <SubjectIcon id={id}/><Check className="subject-tab-check" size={19} aria-hidden="true"/>
                <span>{searchName(name)}</span><b>{facets.subject[id] ?? 0}<span className="sr-only"> งาน</span></b>
            </label>
        </li>)}
    </FilterRail>;
}

/** Every filter but the subject and the province. */
export function JobFilterBar({ facets, total }: { facets: JobFacets; total: number }) {
    const { params } = useLiveSearch();
    const salary = Number(params.salary);
    const options = (filter: ListKey) => <FilterOptions name={filter} label={lists[filter].label} unit="งาน"
        options={lists[filter].options.map(option => ({ value: option, label: option, count: facets[filter][option] ?? 0 }))}/>;
    const panel = (filter: ListKey) => <FilterPanel label={lists[filter].label} chosen={chosenNames(params[filter], shortName)}>{options(filter)}</FilterPanel>;
    const toggles = switches.map(({ key, value, label }) => <FilterSwitch key={key} name={key} value={value} label={label} count={facets[key]}/>);
    return <FilterBar id="job" action="/jobs" keys={filtersOnBar} done={`ดู ${total.toLocaleString('th-TH')} ตำแหน่ง`}
        sort={<SortSelect id="job" action="/jobs" orders={orders}/>}
        sheet={<>
            {options('level')}
            <fieldset className="filter-group"><legend>เงินเดือนเริ่มต้น</legend><SalaryFilter id="sheet-salary" counts={facets.salary}/></fieldset>
            {options('type')}
            {options('schoolType')}
            <fieldset className="filter-group"><legend>เงื่อนไข</legend><div className="filter-options">{toggles}</div></fieldset>
        </>}>
        {panel('level')}
        <FilterPanel label="เงินเดือน" chosen={salary ? `${money(salary)} บาทขึ้นไป` : undefined}><SalaryFilter id="bar-salary" counts={facets.salary}/></FilterPanel>
        {panel('type')}
        {panel('schoolType')}
        {toggles}
    </FilterBar>;
}

/** The province and the subjects chosen, as chips. */
export function placeAndSubjects(params: Record<string, string>, subjects: readonly Pick<Subject, 'id' | 'name'>[]): ActiveFilter[] {
    return [
        ...params.province ? [{ key: 'province', value: params.province, label: params.province }] : [],
        ...listOf(params.subject).map(id => {
            const name = subjects.find(subject => subject.id === id)?.name ?? id;
            return { key: 'subject', value: id, label: searchName(name), full: name, subject: id };
        }),
    ];
}

export function ActiveJobFilters({ subjects }: { subjects: readonly Pick<Subject, 'id' | 'name'>[] }) {
    const { params } = useLiveSearch();
    const active = placeAndSubjects(params, subjects);
    for (const key of Object.keys(lists) as ListKey[])
        active.push(...listOf(params[key]).map(value => ({ key, value, label: value })));
    if (Number(params.salary))
        active.push({ key: 'salary', value: params.salary, label: `${money(Number(params.salary))} บาทขึ้นไป` });
    if (params.salary && params.mayPay)
        active.push({ key: 'mayPay', value: params.mayPay, label: 'รวมงานที่อาจได้ถึง' });
    for (const { key, value, label } of switches)
        if (listOf(params[key]).includes(value))
            active.push({ key, value, label });
    return <ActiveFilters filters={active}/>;
}
