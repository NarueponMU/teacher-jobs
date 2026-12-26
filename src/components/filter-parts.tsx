'use client';
import { useEffect, useRef } from 'react';
import type { FocusEvent, ReactNode, SyntheticEvent } from 'react';
import { ArrowDownWideNarrow, Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { clearedFilters, listOf, toggled } from '@/lib/job-search';
import { KeepParams, SearchLink, useLiveSearch } from './live-search';

/* What the filters of the job search and of the school directory are made of. */

/** A checkbox that changes the search at once. One that would leave nothing says so and stays off, but keeps the focus. */
export function FilterCheckbox({ name, value, count }: { name: string; value: string; count: number }) {
    const { params, update } = useLiveSearch();
    const on = listOf(params[name]).includes(value);
    const useless = !on && !count;
    return <input type="checkbox" name={name} value={value} checked={on} aria-disabled={useless || undefined}
        onChange={() => { if (!useless) update({ [name]: toggled(params[name], value) }); }}/>;
}

/** Tabs standing on the foot of the board, each a choice of the filter `name`. */
export function FilterRail({ name, legend, submit, action, className = '', children }: {
    name: string;
    legend: string;
    /** The button without JavaScript. */
    submit: string;
    action: string;
    className?: string;
    children: ReactNode;
}) {
    const { params } = useLiveSearch();
    const rail = useRef<HTMLFormElement>(null);
    // A tab chosen by the address may stand beyond the edge of a small screen.
    useEffect(() => {
        const form = rail.current, tab = form?.querySelector<HTMLElement>('li:has(:checked)');
        if (form && tab)
            form.scrollLeft += tab.getBoundingClientRect().left - form.getBoundingClientRect().left - (form.clientWidth - tab.offsetWidth) / 2;
    }, []);
    return <form ref={rail} className="subject-rail" action={action} onSubmit={event => event.preventDefault()}>
        <KeepParams params={params} except={[name]}/>
        <fieldset>
            <legend className="sr-only">{legend}</legend>
            <ul className={`subject-tabs ${className}`.trim()} data-chosen={listOf(params[name]).length > 0 || undefined}>{children}</ul>
        </fieldset>
        <noscript><button type="submit" className="btn btn-gold">{submit}</button></noscript>
    </form>;
}

export type FilterOption = { value: string; label: string; count: number; subject?: string; icon?: ReactNode };

/** The options of a filter that takes several, each with what it would find. */
export function FilterOptions({ name, label, unit, options }: { name: string; label: string; unit: string; options: readonly FilterOption[] }) {
    return <fieldset className="filter-group">
        <legend>{label}</legend>
        <div className="filter-options">
            {options.map(({ value, label, count, subject, icon }) => <label key={value} className="filter-option" data-subject={subject}>
                <FilterCheckbox name={name} value={value} count={count}/>
                {icon && <i className="filter-option-icon">{icon}</i>}
                <span>{label}</span><b>{count.toLocaleString('th-TH')}<span> {unit}</span></b>
            </label>)}
        </div>
    </fieldset>;
}

/** A filter that is on or off. */
export function FilterSwitch({ name, value, label, count }: { name: string; value: string; label: string; count: number }) {
    return <label className="filter-pill"><FilterCheckbox name={name} value={value} count={count}/><Check size={16} aria-hidden="true"/>{label}</label>;
}

/** What a button says once something is chosen: "ประถมศึกษา +1". */
export function chosenNames(value: string | undefined, nameOf: (value: string) => string) {
    const [first, ...rest] = listOf(value);
    return first && nameOf(first) + (rest.length ? ` +${rest.length}` : '');
}

/** A button on the bar that opens its options below it. Without JavaScript it opens all the same. */
export function FilterPanel({ label, chosen, wide, children }: {
    label: string;
    chosen?: string;
    /** For a long list, in two columns. */
    wide?: boolean;
    children: ReactNode;
}) {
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
    return <details className="filter-facet" name="search-filter" onToggle={place} onBlur={leave}>
        <summary className="filter-pill" data-on={chosen ? '' : undefined}>
            {chosen ? <><span className="sr-only">{label}: </span>{chosen}</> : label}<ChevronDown size={16} aria-hidden="true"/>
        </summary>
        <div className="filter-panel" data-wide={wide || undefined}>{children}</div>
    </details>;
}

/** The filters on one line above the results, or in a sheet on a small screen. */
export function FilterBar({ id, action, keys, done, sort, sheet, children }: {
    /** Names the sheet: "job-filter-sheet". */
    id: string;
    action: string;
    /** The parameters the bar sets. */
    keys: readonly string[];
    /** The button at the foot of the sheet: "ดู 12 ตำแหน่ง". */
    done: string;
    sort: ReactNode;
    /** The same filters as the sheet lays them out. */
    sheet: ReactNode;
    children: ReactNode;
}) {
    const { params, pending, update } = useLiveSearch();
    const bar = useRef<HTMLFormElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const count = keys.reduce((sum, key) => sum + listOf(params[key]).length, 0);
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

    return <div className="filter-bar">
        <div className="container">
            <button ref={trigger} type="button" className="filter-pill filter-open" data-on={count ? '' : undefined} aria-haspopup="dialog" aria-controls={`${id}-filter-sheet`}
                onClick={() => dialog.current?.showModal()}><SlidersHorizontal size={17} aria-hidden="true"/>ตัวกรอง{count > 0 && ` (${count})`}</button>
            <form ref={bar} className="filter-facets" action={action} aria-label="ตัวกรอง" onSubmit={event => event.preventDefault()}>
                <KeepParams params={params} except={keys}/>
                {children}
                <noscript><button type="submit" className="btn">ใช้ตัวกรอง</button></noscript>
            </form>
            {sort}
        </div>
        <dialog ref={dialog} id={`${id}-filter-sheet`} className="filter-sheet" aria-labelledby="filter-sheet-title" onClose={() => trigger.current?.focus()}
            onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
            <div className="filter-sheet-in">
                <div className="filter-sheet-head">
                    <h2 id="filter-sheet-title">ตัวกรอง</h2>
                    <button type="button" autoFocus className="icon-button" onClick={() => dialog.current?.close()} aria-label="ปิดตัวกรอง"><X size={20} aria-hidden="true"/></button>
                </div>
                <form className="filter-sheet-body" onSubmit={event => event.preventDefault()}>{sheet}</form>
                <div className="filter-sheet-foot">
                    {count > 0 && <button type="button" className="filter-clear" onClick={() => update(Object.fromEntries(keys.map(key => [key, ''])))}>ล้างทั้งหมด</button>}
                    <button type="button" className="btn" onClick={() => dialog.current?.close()}>{pending ? 'กำลังค้นหา…' : done}</button>
                </div>
            </div>
        </dialog>
    </div>;
}

/** The order of the results. The first one is what a search without a choice gives. */
export function SortSelect({ id, action, orders }: { id: string; action: string; orders: readonly (readonly [value: string, label: string])[] }) {
    const { params, update } = useLiveSearch();
    const [[standard]] = orders;
    return <form action={action} className="filter-sort" onSubmit={event => event.preventDefault()}>
        <KeepParams params={params} except={['sort']}/>
        <label htmlFor={`${id}-sort`} className="sr-only">เรียงตาม</label>
        <ArrowDownWideNarrow size={18} aria-hidden="true"/>
        <select name="sort" id={`${id}-sort`} value={params.sort || standard}
            onChange={event => update({ sort: event.target.value === standard ? '' : event.target.value })}>
            {orders.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true"/>
        <noscript><button type="submit" className="btn btn-secondary small">เรียง</button></noscript>
    </form>;
}

export type ActiveFilter = {
    key: string;
    value: string;
    label: string;
    /** The whole name, when the label is a short one. */
    full?: string;
    /** Gives the chip the colours of a subject or of a kind of school. */
    subject?: string;
    kind?: string;
};
/** What the search is narrowed to, each piece with a way to let it go. */
export function ActiveFilters({ filters }: { filters: readonly ActiveFilter[] }) {
    const { params } = useLiveSearch();
    if (!filters.length)
        return null;
    return <ul className="active-filters" aria-label="ตัวกรองที่ใช้อยู่">
        {filters.map(({ key, value, label, full = label, subject, kind }) => <li key={key + value} data-subject={subject} data-kind={kind}>
            <SearchLink changes={{ [key]: toggled(params[key], value) }} label={`นำตัวกรอง ${full} ออก`}>{label}<X size={14} aria-hidden="true"/></SearchLink>
        </li>)}
        <li><SearchLink changes={clearedFilters} className="clear-filters">ล้างทั้งหมด</SearchLink></li>
    </ul>;
}
