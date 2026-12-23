'use client';
import { useLiveSearch } from '@/components/live-search';

/** One-tap school type filter under the search console; tapping the chosen type again clears it. */
export function SchoolTypeChips({ types }: { types: readonly string[] }) {
    const { params, update } = useLiveSearch();
    return <div className="console-popular">
        <span id="school-type-label">ประเภท</span>
        <ul aria-labelledby="school-type-label">
            {types.map(type => <li key={type}>
                <button type="button" aria-pressed={params.type === type}
                    onClick={() => update({ type: params.type === type ? '' : type })}>{type.replace(/^โรงเรียน/, '')}</button>
            </li>)}
        </ul>
    </div>;
}
