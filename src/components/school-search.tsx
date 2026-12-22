'use client';
import Link from 'next/link';
import { School, SearchX } from 'lucide-react';
import { useLiveSearch } from '@/components/live-search';
import { schoolFilterKeys } from '@/lib/schools';

const cleared = Object.fromEntries(schoolFilterKeys.map(key => [key, undefined]));

/** One-tap school type filter under the search console; tapping the chosen type again clears it. */
export function SchoolTypeChips({ types }: { types: readonly string[] }) {
    const { params, update } = useLiveSearch();
    return <div className="console-popular">
        <span id="school-type-label">ประเภท</span>
        <ul aria-labelledby="school-type-label">
            {types.map(type => <li key={type}>
                <button type="button" aria-pressed={params.type === type}
                    onClick={() => update({ type: params.type === type ? undefined : type })}>{type.replace(/^โรงเรียน/, '')}</button>
            </li>)}
        </ul>
    </div>;
}

export function SchoolEmptyState({ query, filtered }: { query?: string; filtered: boolean }) {
    const { update } = useLiveSearch();
    if (!query && !filtered)
        return <div className="job-empty">
            <span className="job-empty-icon" aria-hidden="true"><School size={28}/></span>
            <h3>ยังไม่มีโรงเรียนที่ผ่านการยืนยัน</h3>
            <p>โรงเรียนที่ทีมงานตรวจเอกสารแล้ว<span className="nowrap">จะแสดงที่นี่</span></p>
            <div className="job-empty-actions"><Link href="/for-schools" className="btn btn-secondary">สำหรับโรงเรียน</Link></div>
        </div>;
    return <div className="job-empty">
        <span className="job-empty-icon" aria-hidden="true"><SearchX size={28}/></span>
        <h3>{query ? `ไม่พบโรงเรียนที่ตรงกับ “${query}”` : 'ยังไม่พบโรงเรียนตามตัวกรองนี้'}</h3>
        <p>{query ? `ลองพิมพ์เพียงบางส่วนของชื่อ${filtered ? ' หรือล้างตัวกรอง' : ''}` : 'ลองเลือกจังหวัดใกล้เคียง หรือประเภทโรงเรียนอื่น'}</p>
        <div className="job-empty-actions">
            {query && <button type="button" className="btn" onClick={() => update({ q: undefined })}>ล้างคำค้น</button>}
            {filtered && <button type="button" className={query ? 'btn btn-secondary' : 'btn'} onClick={() => update(cleared)}>ล้างตัวกรองทั้งหมด</button>}
        </div>
    </div>;
}
