export const money = (value: number | null) => value === null ? 'ตามตกลง' : new Intl.NumberFormat('th-TH').format(value);
export const salary = (min: number | null, max: number | null) => min === null ? 'เงินเดือนตามตกลง' : `${money(min)}${max !== null ? ` – ${money(max)}` : '+'} บาท`;
export function date(value: string | undefined | null, time = false) {
    if (!value)
        return 'ยังไม่ระบุ';
    return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Asia/Bangkok' }).format(new Date(value));
}
export function daysLeft(value: string, at = Date.now()) { return Math.max(0, Math.ceil((new Date(value).getTime() - at) / 86400000)); }
export const localDateTime = (value: string) => new Date(new Date(value).getTime() + 7 * 3600000).toISOString().slice(0, 16);
/** คุณ and a first name. Thai names follow it directly; a name in another script needs a space. */
export function courtesyName(name: string) {
    const first = name.trim().split(/\s+/)[0];
    return /^[\u0E00-\u0E7F]/.test(first) ? `คุณ${first}` : `คุณ ${first}`;
}
