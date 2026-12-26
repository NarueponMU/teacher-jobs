'use client';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { money } from '@/lib/format';
import { salarySteps } from '@/lib/job-search';
import { useLiveSearch } from './live-search';

const DEBOUNCE_MS = 250;
/** The slider's first stop asks for no pay at all. */
const none = salarySteps[0] - 5000, last = salarySteps[salarySteps.length - 1];

/**
 * The lowest starting pay, on a slider under a bar for each step: how many openings start there. It searches once the
 * slider rests, not at every step on the way.
 */
export function SalaryFilter({ id, counts }: {
    id: string;
    /** Openings that start below the first step, then from each step up to the next. */
    counts: readonly number[];
}) {
    const { params, update } = useLiveSearch();
    const [dragged, setDragged] = useState<number | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    const asked = dragged ?? (Number(params.salary) || none);
    const at = Math.min(Math.max(asked, none), last);
    const chosen = asked > none;
    const found = counts.slice(1).filter((_, step) => salarySteps[step] >= at).reduce((sum, count) => sum + count, 0);
    const tallest = Math.max(...counts, 1);

    function change(value: number) {
        setDragged(value);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            setDragged(null);
            update({ salary: value > none ? String(value) : '' });
        }, DEBOUNCE_MS);
    }
    return <div className="salary-filter">
        <p aria-hidden="true">{chosen ? <>เริ่มต้น <b>{money(asked)}</b> บาทขึ้นไป</> : <b>ไม่จำกัด</b>}</p>
        <div className="salary-bars" aria-hidden="true">
            {counts.map((count, step) => <i key={step} data-in={none + step * 5000 >= at || undefined} data-none={!count || undefined}
                style={{ '--tall': count / tallest } as CSSProperties}/>)}
        </div>
        <input id={id} type="range" min={none} max={last} step={5000} value={at} onChange={event => change(Number(event.target.value))}
            aria-label="เงินเดือนเริ่มต้น" aria-valuetext={chosen ? `${money(asked)} บาทขึ้นไป มี ${found} งาน` : 'ไม่จำกัด'}
            style={{ '--at': (at - none) / (last - none) } as CSSProperties}/>
        <div className="salary-ends" aria-hidden="true"><span>ไม่จำกัด</span><span>{money(last)} บาท</span></div>
        <noscript><select name="salary" aria-label="เงินเดือนเริ่มต้น" defaultValue={params.salary ?? ''}>
            <option value="">ไม่จำกัด</option>
            {salarySteps.map(step => <option key={step} value={step}>{money(step)} บาทขึ้นไป</option>)}
        </select></noscript>
    </div>;
}
