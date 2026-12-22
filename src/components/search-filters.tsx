'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import type { Subject } from '@/lib/types';
import type { JobFilters } from '@/repositories';
import { levels, jobTypes, schoolTypes } from '@/messages/th';
import { clearedFilters } from '@/lib/job-search';
import { KeepParams, isPlainClick, useLiveSearch } from './live-search';

type FilterField = { key: keyof JobFilters; label: string; options: readonly (readonly [string, string])[] };

const moreFields: FilterField[] = [
    { key: 'schoolType', label: 'ประเภทโรงเรียน', options: schoolTypes.map(type => [type, type]) },
    { key: 'salary', label: 'เงินเดือนขั้นต่ำ', options: [['20000', '20,000 บาท'], ['30000', '30,000 บาท'], ['40000', '40,000 บาท'], ['50000', '50,000 บาท']] },
    { key: 'experience', label: 'ประสบการณ์', options: [['new', 'ยินดีรับครูจบใหม่']] },
    { key: 'license', label: 'ใบอนุญาตครู', options: [['no', 'ไม่บังคับใบอนุญาต']] },
];

function mainFields(subjects: Subject[]): FilterField[] {
    return [
        { key: 'subject', label: 'กลุ่มสาระ', options: subjects.map(subject => [subject.id, subject.name]) },
        { key: 'level', label: 'ระดับชั้น', options: levels.map(level => [level, level]) },
        { key: 'type', label: 'ประเภทการจ้างงาน', options: jobTypes.map(type => [type, type]) },
    ];
}

/** A link that works without JavaScript and, with it, applies the change in place. */
function FilterLink({ href, changes, className, label, children }: {
    href: string;
    changes: Record<string, string | undefined>;
    className?: string;
    label?: string;
    children: ReactNode;
}) {
    const { update } = useLiveSearch();
    return <Link href={href} className={className} aria-label={label} onClick={event => {
        if (!isPlainClick(event))
            return;
        event.preventDefault();
        update(changes);
    }}>{children}</Link>;
}

export function ActiveJobFilters({ subjects }: { subjects: Subject[] }) {
    const { params } = useLiveSearch();
    const active = [...mainFields(subjects), ...moreFields].flatMap(({ key, options }) => {
        const value = params[key];
        return value ? [{ key, label: options.find(([id]) => id === value)?.[1] ?? value }] : [];
    });
    if (params.province)
        active.unshift({ key: 'province', label: params.province });
    if (!active.length)
        return null;
    const clear = new URLSearchParams();
    if (params.q)
        clear.set('q', params.q);
    if (params.sort)
        clear.set('sort', params.sort);
    return <ul className="active-filters" aria-label="ตัวกรองที่ใช้อยู่">
        {active.map(({ key, label }) => {
            const remaining = new URLSearchParams(Object.entries(params).filter(([name, value]) => name !== key && name !== 'page' && value));
            return <li key={key}>
                <FilterLink href={`/jobs?${remaining}`} changes={{ [key]: undefined }} label={`นำตัวกรอง ${label} ออก`}>{label}<X size={14} aria-hidden="true"/></FilterLink>
            </li>;
        })}
        <li><FilterLink href={`/jobs?${clear}`} changes={clearedFilters} className="clear-filters">ล้างตัวกรอง</FilterLink></li>
    </ul>;
}

export function SearchFilters({ subjects, total }: { subjects: Subject[]; total: number }) {
    const { params, pending, update } = useLiveSearch();
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const primary = mainFields(subjects);
    const fields = [...primary, ...moreFields];
    const count = fields.filter(({ key }) => params[key]).length;
    const [moreOpen, setMoreOpen] = useState(() => moreFields.some(({ key }) => params[key]));

    function filterForm(prefix: string) {
        function renderField({ key, label, options }: FilterField) {
            const id = `${prefix}-${key}`;
            const value = params[key] ?? '';
            return <div className="job-search-control" key={key}>
                <label htmlFor={id}>{label}</label>
                <div className="job-control-input">
                    <select id={id} name={key} value={value} data-active={value ? '' : undefined}
                        onChange={event => update({ [key]: event.target.value || undefined })}>
                        <option value="">ทั้งหมด</option>
                        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
                    </select>
                    <ChevronDown className="job-control-chevron" size={16} aria-hidden="true"/>
                </div>
            </div>;
        }
        return <form className="job-filter-form" action="/jobs" onSubmit={event => event.preventDefault()}>
            <KeepParams params={params} except={fields.map(field => field.key)}/>
            <div className="filter-fields">
                <div className="job-filter-controls">{primary.map(renderField)}</div>
                <details className="job-filter-more" open={moreOpen} onToggle={event => setMoreOpen(event.currentTarget.open)}>
                    <summary>ตัวกรองเพิ่มเติม<ChevronDown size={16} aria-hidden="true"/></summary>
                    <div className="job-filter-controls">{moreFields.map(renderField)}</div>
                </details>
            </div>
            <noscript><button type="submit" className="btn full">ใช้ตัวกรอง</button></noscript>
        </form>;
    }
    const clearButton = count > 0 && <button type="button" className="filter-clear" onClick={() => update(clearedFilters)}>ล้างทั้งหมด</button>;
    return <>
        <button ref={trigger} type="button" className="filter-mobile" aria-haspopup="dialog" aria-controls="job-filter-dialog"
            onClick={() => dialog.current?.showModal()}><SlidersHorizontal size={17} aria-hidden="true"/>กรองตำแหน่งงาน{count > 0 && ` (${count})`}</button>
        <aside className="filter-panel desktop-filters" aria-labelledby="desktop-filter-heading">
            <div className="filter-header">
                <h2 id="desktop-filter-heading"><SlidersHorizontal size={17} aria-hidden="true"/> ตัวกรอง</h2>
                {clearButton}
            </div>
            {filterForm('desktop')}
        </aside>
        <dialog ref={dialog} id="job-filter-dialog" className="filter-dialog" aria-labelledby="mobile-filter-heading" onClose={() => trigger.current?.focus()}>
            <div className="filter-header">
                <h2 id="mobile-filter-heading">กรองตำแหน่งงาน</h2>
                <button type="button" autoFocus className="icon-button" onClick={() => dialog.current?.close()} aria-label="ปิดตัวกรอง"><X size={20}/></button>
            </div>
            {filterForm('mobile')}
            <div className="filter-dialog-actions">
                {clearButton}
                <button type="button" className="btn" onClick={() => dialog.current?.close()}>
                    {pending ? 'กำลังค้นหา…' : `ดู ${total.toLocaleString('th-TH')} ตำแหน่ง`}
                </button>
            </div>
        </dialog>
    </>;
}

export function SortSelect() {
    const { params, update } = useLiveSearch();
    return <form action="/jobs" className="sort-form" onSubmit={event => event.preventDefault()}>
        <KeepParams params={params} except={['sort']}/>
        <label htmlFor="job-sort">เรียงตาม</label>
        <div className="job-control-input">
            <select name="sort" id="job-sort" value={params.sort || 'latest'}
                onChange={event => update({ sort: event.target.value === 'latest' ? undefined : event.target.value })}>
                <option value="latest">ประกาศล่าสุด</option><option value="recommended">ตรงกับฉันมากที่สุด</option>
                <option value="salary">เงินเดือนสูงสุด</option><option value="closing">ใกล้หมดเขต</option>
            </select>
            <ChevronDown className="job-control-chevron" size={16} aria-hidden="true"/>
        </div>
        <noscript><button type="submit" className="btn btn-secondary small">เรียง</button></noscript>
    </form>;
}
