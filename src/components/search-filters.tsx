'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import type { Subject } from '@/lib/types';
import type { JobFilters } from '@/repositories';
import { levels, jobTypes, schoolTypes } from '@/messages/th';

type FilterField = { key: keyof JobFilters; label: string; options: readonly (readonly [string, string])[] };
type FilterProps = { subjects: Subject[]; filters: JobFilters };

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

export function ActiveJobFilters({ subjects, filters }: FilterProps) {
    const active = [...mainFields(subjects), ...moreFields].flatMap(({ key, options }) => {
        const value = filters[key];
        return value ? [{ key, label: options.find(([id]) => id === value)?.[1] ?? value }] : [];
    });
    if (filters.province) active.unshift({ key: 'province', label: filters.province });
    const clear = new URLSearchParams();
    if (filters.q) clear.set('q', filters.q);
    if (filters.sort) clear.set('sort', filters.sort);
    return active.length > 0 && <ul className="active-filters" aria-label="ตัวกรองที่ใช้อยู่">
        {active.map(({ key, label }) => {
            const remaining = new URLSearchParams(Object.entries(filters).filter(([name, value]) => name !== key && name !== 'page' && value));
            return <li key={key}><Link href={`/jobs?${remaining}`} aria-label={`นำตัวกรอง ${label} ออก`}>{label}<X size={14}/></Link></li>;
        })}
        <li><Link href={`/jobs?${clear}`} className="clear-filters">ล้างตัวกรอง</Link></li>
    </ul>;
}

export function SearchFilters({ subjects, filters }: FilterProps) {
    const dialog = useRef<HTMLDialogElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const primary = mainFields(subjects);
    const fields = [...primary, ...moreFields];
    const count = fields.filter(({ key }) => filters[key]).length;
    const showMore = moreFields.some(({ key }) => filters[key]);

    function filterForm(prefix: string) {
        function renderField({ key, label, options }: FilterField) {
            const id = `${prefix}-${key}`;
            return <div className="job-search-control" key={key}>
                <label htmlFor={id}>{label}</label>
                <div className="job-control-input">
                    <select id={id} name={key} defaultValue={filters[key] ?? ''}>
                        <option value="">ทั้งหมด</option>
                        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                    </select>
                    <ChevronDown className="job-control-chevron" size={16} aria-hidden="true"/>
                </div>
            </div>;
        }
        return <form className="job-filter-form" action="/jobs" key={JSON.stringify(filters)}>
            {Object.entries(filters).filter(([key, value]) => value && key !== 'page' && !fields.some(field => field.key === key))
                .map(([key, value]) => <input key={key} type="hidden" name={key} value={value}/>)}
            <div className="filter-fields">
                <div className="job-filter-controls">{primary.map(renderField)}</div>
                <details className="job-filter-more" open={showMore}>
                    <summary>ตัวกรองเพิ่มเติม<ChevronDown size={16} aria-hidden="true"/></summary>
                    <div className="job-filter-controls">{moreFields.map(renderField)}</div>
                </details>
            </div>
            <button type="submit" className="btn full">ใช้ตัวกรอง</button>
        </form>;
    }
    return <>
        <button ref={trigger} type="button" className="filter-mobile" aria-haspopup="dialog" aria-controls="job-filter-dialog"
            onClick={() => dialog.current?.showModal()}><SlidersHorizontal size={17} aria-hidden="true"/>กรองตำแหน่งงาน{count > 0 && ` (${count})`}</button>
        <aside className="filter-panel desktop-filters" aria-labelledby="desktop-filter-heading">
            <div className="filter-header"><h2 id="desktop-filter-heading"><SlidersHorizontal size={17} aria-hidden="true"/> ตัวกรอง</h2></div>
            {filterForm('desktop')}
        </aside>
        <dialog ref={dialog} id="job-filter-dialog" className="filter-dialog" aria-labelledby="mobile-filter-heading" onClose={() => trigger.current?.focus()}>
            <div className="filter-header">
                <h2 id="mobile-filter-heading">กรองตำแหน่งงาน</h2>
                <button type="button" autoFocus className="icon-button" onClick={() => dialog.current?.close()} aria-label="ปิดตัวกรอง"><X size={20}/></button>
            </div>
            {filterForm('mobile')}
        </dialog>
    </>;
}

export function SortSelect({ value, filters }: { value: string; filters: Record<string, string> }) {
    return <form action="/jobs" className="sort-form">
        {Object.entries(filters).filter(([key, value]) => value && !['sort', 'page'].includes(key))
            .map(([key, value]) => <input type="hidden" name={key} value={value} key={key}/>)}
        <label htmlFor="job-sort">เรียงตาม</label>
        <div className="job-control-input">
            <select name="sort" id="job-sort" key={value} defaultValue={value}>
                <option value="latest">ประกาศล่าสุด</option><option value="recommended">ตรงกับฉันมากที่สุด</option>
                <option value="salary">เงินเดือนสูงสุด</option><option value="closing">ใกล้หมดเขต</option>
            </select>
            <ChevronDown className="job-control-chevron" size={16} aria-hidden="true"/>
        </div>
        <button type="submit" className="btn btn-secondary small">เรียง</button>
    </form>;
}
