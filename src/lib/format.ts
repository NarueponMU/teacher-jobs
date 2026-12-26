export const money = (value: number | null) => value === null ? 'ตามตกลง' : new Intl.NumberFormat('th-TH').format(value);
/** "20,000 – 30,000", for a job that says what it pays. */
export const payRange = (min: number, max: number | null) => `${money(min)}${max !== null ? ` – ${money(max)}` : '+'}`;
export const salary = (min: number | null, max: number | null) => min === null ? 'เงินเดือนตามตกลง' : `${payRange(min, max)} บาท`;
export function date(value: string | undefined | null, withTime = false) {
    if (!value)
        return 'ยังไม่ระบุ';
    const day = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(value));
    return withTime ? `${day} ${time(value)}` : day;
}
/** The time in Thailand. Intl is left out of it: some versions of Node add น. to a Thai time and others do not. */
export const time = (value: string) => `${localDateTime(value).slice(11)} น.`;
export function daysLeft(value: string, at = Date.now()) { return Math.max(0, Math.ceil((new Date(value).getTime() - at) / 86400000)); }
export const localDateTime = (value: string) => new Date(new Date(value).getTime() + 7 * 3600000).toISOString().slice(0, 16);
/** คุณ and a first name. Thai names follow it directly; a name in another script needs a space. */
export function courtesyName(name: string) {
    const first = name.trim().split(/\s+/)[0];
    return /^[\u0E00-\u0E7F]/.test(first) ? `คุณ${first}` : `คุณ ${first}`;
}
