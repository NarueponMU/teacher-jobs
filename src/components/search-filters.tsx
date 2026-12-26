'use client';
import { useEffect, useRef } from 'react';
import type { FocusEvent, ReactNode, SyntheticEvent } from 'react';
import { ArrowDownWideNarrow, Check, ChevronDown, LayoutGrid, SlidersHorizontal, X } from 'lucide-react';
import type { Subject } from '@/lib/types';
import type { JobFacets } from '@/services/job-facets';
import { levels, jobTypes, schoolTypes } from '@/messages/th';
import { clearedFilters, listOf, searchName, toggled } from '@/lib/job-search';
import { money } from '@/lib/format';
import { KeepParams, SearchLink, useLiveSearch } from './live-search';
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
const shortNames: Record<string, string> = { 'มัธยมศึกษาตอนต้น': 'ม.ต้น', 'มัธยมศึกษาตอนปลาย': 'ม.ปลาย' };
/** An option's name on a button that already says, or once said, what it filters. */
const shortName = (option: string) => shortNames[option] ?? option.replace(/^โรงเรียน/, '');

/** A checkbox that changes the search at once. One that would leave nothing says so and stays off, but keeps the focus. */
function FilterCheckbox({ name, value, count }: { name: string; value: string; count: number }) {
    const { params, update } = useLiveSearch();
    const on = listOf(params[name]).includes(value);
    const useless = !on && !count;
    return <input type="checkbox" name={name} value={value} checked={on} aria-disabled={useless || undefined}
        onChange={() => { if (!useless) update({ [name]: toggled(params[name], value) }); }}/>;
}

/** The subjects as the dividers of a binder, standing on the edge of the results. */
export function SubjectTabs({ subjects, facets }: { subjects: readonly Pick<Subject, 'id' | 'name'>[]; facets: JobFacets }) {
    const { params } = useLiveSearch();
    const chosen = listOf(params.subject).length > 0;
    const rail = useRef<HTMLFormElement>(null);
    // A subject chosen by the address may stand beyond the edge of a small screen.
    useEffect(() => {
        const form = rail.current, tab = form?.querySelector<HTMLElement>('li:has(:checked)');
        if (form && tab)
            form.scrollLeft += tab.getBoundingClientRect().left - form.getBoundingClientRect().left - (form.clientWidth - tab.offsetWidth) / 2;
    }, []);
    return <form ref={rail} className="subject-rail" action="/jobs" onSubmit={event => event.preventDefault()}>
        <KeepParams params={params} except={['subject']}/>
        <fieldset>
            <legend className="sr-only">กลุ่มสาระ</legend>
            <ul className="subject-tabs" data-chosen={chosen || undefined}>
                <li><SearchLink changes={{ subject: '' }} className="subject-tab is-all" current={!chosen}>
                    <LayoutGrid size={19} aria-hidden="true"/><span>ทุกวิชา</span><b>{facets.anySubject}<span className="sr-only"> งาน</span></b>
                </SearchLink></li>
                {subjects.map(({ id, name }) => <li key={id} data-subject={id}>
                    <label className="subject-tab">
                        <FilterCheckbox name="subject" value={id} count={facets.subject[id] ?? 0}/>
                        <SubjectIcon id={id}/><Check className="subject-tab-check" size={19} aria-hidden="true"/>
                        <span>{searchName(name)}</span><b>{facets.subject[id] ?? 0}<span className="sr-only"> งาน</span></b>
                    </label>
                </li>)}
            </ul>
        </fieldset>
        <noscript><button type="submit" className="btn btn-gold">ดูกลุ่มสาระที่เลือก</button></noscript>
    </form>;
}

function OptionList({ filter, facets }: { filter: ListKey; facets: JobFacets }) {
    const { label, options } = lists[filter];
    return <fieldset className="filter-group">
        <legend>{label}</legend>
        <div className="filter-options">
            {options.map(option => {
                const count = facets[filter][option] ?? 0;
                return <label key={option} className="filter-option">
                    <FilterCheckbox name={filter} value={option} count={count}/>
                    <span>{option}</span><b>{count.toLocaleString('th-TH')}<span> งาน</span></b>
                </label>;
            })}
        </div>
    </fieldset>;
}

/** A button on the bar that opens its options below it. Without JavaScript it opens all the same. */
function FilterPanel({ label, chosen, children }: { label: string; chosen?: string; children: ReactNode }) {
    /** Near the right edge the panel hangs from the other end of its button. */
    function place(event: SyntheticEvent<HTMLDetailsElement>) {
        const panel = event.currentTarget.querySelector<HTMLElement>('.filter-panel')!;
        panel.removeAttribute('data-end');
        panel.toggleAttribute('data-end', event.currentTarget.open && panel.getBoundingClientRect().right > document.documentElement.clientWidth - 8);
    }
    /** Closes once the focus moves on. Pressing an option's label hands it to the page around the panel for a moment, which is not that. */
    function leave(event: FocusEvent<HTMLDetailsElement>) {
        const panel = event.currentTarget, next = event.relatedTarget;
        if (next && !panel.contains(next) && !next.contains(panel))
            panel.open = false;
    }
    return <details className="filter-facet" name="job-filter" onToggle={place} onBlur={leave}>
        <summary className="filter-pill" data-on={chosen ? '' : undefined}>
            {chosen ? <><span className="sr-only">{label}: </span>{chosen}</> : label}<ChevronDown size={16} aria-hidden="true"/>
        </summary>
        <div className="filter-panel">{children}</div>
    </details>;
}

/** Every filter but the subject and the province: on one line above the results, or in a sheet on a small screen. */
export function JobFilterBar({ facets, total }: { facets: JobFacets; total: number }) {
    const { params, pending, update } = useLiveSearch();
    const bar = useRef<HTMLFormElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const count = filtersOnBar.reduce((sum, key) => sum + (key === 'salary' ? Number(Boolean(params.salary)) : listOf(params[key]).length), 0);
    const salary = Number(params.salary);
    const names = (filter: ListKey) => {
        const [first, ...rest] = listOf(params[filter]);
        return first && shortName(first) + (rest.length ? ` +${rest.length}` : '');
    };
    // An open panel closes when a press lands anywhere else, and on Escape, which goes back to its button.
    useEffect(() => {
        const open = () => bar.current?.querySelector<HTMLDetailsElement>('details[open]');
        function press(event: PointerEvent) {
            const panel = open();
            if (panel && !panel.contains(event.target as Node))
                panel.open = false;
        }
        function key(event: KeyboardEvent) {
            const panel = event.key === 'Escape' && open();
            if (!panel)
                return;
            panel.open = false;
            panel.querySelector('summary')?.focus();
        }
        document.addEventListener('pointerdown', press);
        document.addEventListener('keydown', key);
        return () => {
            document.removeEventListener('pointerdown', press);
            document.removeEventListener('keydown', key);
        };
    }, []);

    const toggles = switches.map(({ key, value, label }) => <label key={key} className="filter-pill">
        <FilterCheckbox name={key} value={value} count={facets[key]}/><Check size={16} aria-hidden="true"/>{label}
    </label>);
    return <div className="filter-bar">
        <div className="container">
            <button ref={trigger} type="button" className="filter-pill filter-open" data-on={count ? '' : undefined} aria-haspopup="dialog" aria-controls="job-filter-sheet"
                onClick={() => dialog.current?.showModal()}><SlidersHorizontal size={17} aria-hidden="true"/>ตัวกรอง{count > 0 && ` (${count})`}</button>
            <form ref={bar} className="filter-facets" action="/jobs" aria-label="ตัวกรอง" onSubmit={event => event.preventDefault()}>
                <KeepParams params={params} except={filtersOnBar}/>
                <FilterPanel label={lists.level.label} chosen={names('level')}><OptionList filter="level" facets={facets}/></FilterPanel>
                <FilterPanel label="เงินเดือน" chosen={salary ? `${money(salary)} บาทขึ้นไป` : undefined}><SalaryFilter id="bar-salary" counts={facets.salary}/></FilterPanel>
                <FilterPanel label={lists.type.label} chosen={names('type')}><OptionList filter="type" facets={facets}/></FilterPanel>
                <FilterPanel label={lists.schoolType.label} chosen={names('schoolType')}><OptionList filter="schoolType" facets={facets}/></FilterPanel>
                {toggles}
                <noscript><button type="submit" className="btn">ใช้ตัวกรอง</button></noscript>
            </form>
            <SortSelect/>
        </div>
        <dialog ref={dialog} id="job-filter-sheet" className="filter-sheet" aria-labelledby="filter-sheet-title" onClose={() => trigger.current?.focus()}
            onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
            <div className="filter-sheet-in">
                <div className="filter-sheet-head">
                    <h2 id="filter-sheet-title">ตัวกรอง</h2>
                    <button type="button" autoFocus className="icon-button" onClick={() => dialog.current?.close()} aria-label="ปิดตัวกรอง"><X size={20} aria-hidden="true"/></button>
                </div>
                <form className="filter-sheet-body" onSubmit={event => event.preventDefault()}>
                    <OptionList filter="level" facets={facets}/>
                    <fieldset className="filter-group"><legend>เงินเดือนเริ่มต้น</legend><SalaryFilter id="sheet-salary" counts={facets.salary}/></fieldset>
                    <OptionList filter="type" facets={facets}/>
                    <OptionList filter="schoolType" facets={facets}/>
                    <fieldset className="filter-group"><legend>เงื่อนไข</legend><div className="filter-options">{toggles}</div></fieldset>
                </form>
                <div className="filter-sheet-foot">
                    {count > 0 && <button type="button" className="filter-clear" onClick={() => update(Object.fromEntries(filtersOnBar.map(key => [key, ''])))}>ล้างทั้งหมด</button>}
                    <button type="button" className="btn" onClick={() => dialog.current?.close()}>
                        {pending ? 'กำลังค้นหา…' : `ดู ${total.toLocaleString('th-TH')} ตำแหน่ง`}
                    </button>
                </div>
            </div>
        </dialog>
    </div>;
}

function SortSelect() {
    const { params, update } = useLiveSearch();
    return <form action="/jobs" className="filter-sort" onSubmit={event => event.preventDefault()}>
        <KeepParams params={params} except={['sort']}/>
        <label htmlFor="job-sort" className="sr-only">เรียงตาม</label>
        <ArrowDownWideNarrow size={18} aria-hidden="true"/>
        <select name="sort" id="job-sort" value={params.sort || 'latest'}
            onChange={event => update({ sort: event.target.value === 'latest' ? '' : event.target.value })}>
            <option value="latest">ประกาศล่าสุด</option><option value="recommended">ตรงกับฉันมากที่สุด</option>
            <option value="salary">เงินเดือนสูงสุด</option><option value="closing">ใกล้หมดเขต</option>
        </select>
        <ChevronDown size={16} aria-hidden="true"/>
        <noscript><button type="submit" className="btn btn-secondary small">เรียง</button></noscript>
    </form>;
}

/** What the search is narrowed to, each piece with a way to let it go. */
export function ActiveJobFilters({ subjects }: { subjects: readonly Pick<Subject, 'id' | 'name'>[] }) {
    const { params } = useLiveSearch();
    const active: { key: string; value: string; label: string; full?: string }[] = [];
    if (params.province)
        active.push({ key: 'province', value: params.province, label: params.province });
    for (const id of listOf(params.subject)) {
        const name = subjects.find(subject => subject.id === id)?.name ?? id;
        active.push({ key: 'subject', value: id, label: searchName(name), full: name });
    }
    for (const key of Object.keys(lists) as ListKey[])
        active.push(...listOf(params[key]).map(value => ({ key, value, label: value })));
    if (Number(params.salary))
        active.push({ key: 'salary', value: params.salary, label: `${money(Number(params.salary))} บาทขึ้นไป` });
    if (params.salary && params.mayPay)
        active.push({ key: 'mayPay', value: params.mayPay, label: 'รวมงานที่อาจได้ถึง' });
    for (const { key, value, label } of switches)
        if (listOf(params[key]).includes(value))
            active.push({ key, value, label });
    if (!active.length)
        return null;
    return <ul className="active-filters" aria-label="ตัวกรองที่ใช้อยู่">
        {active.map(({ key, value, label, full = label }) => <li key={key + value} data-subject={key === 'subject' ? value : undefined}>
            <SearchLink changes={{ [key]: toggled(params[key], value) }} label={`นำตัวกรอง ${full} ออก`}>{label}<X size={14} aria-hidden="true"/></SearchLink>
        </li>)}
        <li><SearchLink changes={clearedFilters} className="clear-filters">ล้างทั้งหมด</SearchLink></li>
    </ul>;
}
