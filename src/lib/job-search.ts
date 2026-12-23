import { money } from './format.ts';

/** Every job search parameter "ล้างตัวกรอง" removes. The search text and the sort order stay. */
export const filterKeys = ['province', 'subject', 'level', 'type', 'schoolType', 'salary', 'mayPay', 'experience', 'license'] as const;
type FilterKey = typeof filterKeys[number];
/** New values for search parameters. An empty one removes the parameter: `undefined` is lost on the way from the server to the browser. */
export type Changes = Record<string, string>;
export const clearedFilters: Changes = Object.fromEntries(filterKeys.map(key => [key, '']));

/** One change to a search that found nothing. */
export type Way = { label: string; changes: Changes };
/** A way that does find something, and how much. */
export type OpenWay = Way & { count: number };

/** What a search opens up to without each filter, the least of what was asked given up first. */
const withoutFilter: readonly (readonly [FilterKey, string])[] = [
    ['salary', 'ไม่จำกัดเงินเดือน'], ['license', 'รวมงานที่ต้องมีใบอนุญาต'], ['experience', 'รวมงานที่ต้องมีประสบการณ์'],
    ['type', 'ดูทุกประเภทการจ้างงาน'], ['schoolType', 'ดูทุกประเภทโรงเรียน'], ['level', 'ดูทุกระดับชั้น'],
    ['province', 'ดูทุกจังหวัด'], ['subject', 'ดูทุกกลุ่มสาระ'],
];

/** Changes worth trying when a search finds no job, closest to what was asked first. `corrected` is the search text spelled right. */
export function waysToTry(params: Record<string, string | undefined>, corrected?: string): Way[] {
    const q = params.q?.trim();
    const filtered = withoutFilter.filter(([key]) => params[key]);
    const ways: Way[] = [];
    if (corrected) {
        ways.push({ label: `ค้นหา “${corrected}”`, changes: { q: corrected } });
        if (filtered.length)
            ways.push({ label: `ค้นหา “${corrected}” โดยไม่ใช้ตัวกรอง`, changes: { ...clearedFilters, q: corrected } });
    }
    if (params.salary && !params.mayPay)
        ways.push({ label: `รวมงานที่อาจได้ถึง ${money(Number(params.salary))} บาท`, changes: { mayPay: '1' } });
    for (const [key, label] of filtered)
        ways.push({ label, changes: key === 'salary' ? { salary: '', mayPay: '' } : { [key]: '' } });
    if (q && filtered.length > 1)
        ways.push({ label: `ค้นหา “${q}” โดยไม่ใช้ตัวกรอง`, changes: clearedFilters });
    if (q && filtered.length)
        ways.push({ label: `ใช้ตัวกรองเดิม โดยไม่ใช้คำว่า “${q}”`, changes: { q: '' } });
    return ways;
}

/** A subject's name short enough for a button, and still found by a search: "วิทยาศาสตร์" for "วิทยาศาสตร์และเทคโนโลยี". */
export const searchName = (subject: string) => subject.split(/ |และ/)[0];
