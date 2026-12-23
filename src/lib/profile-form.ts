import type { Profile } from './types.ts';
import { json } from './types.ts';
import { levels, provinces } from '../messages/th.ts';

/** The parts of the profile form, in order. The first three hold everything an application needs. */
export const profileParts = [
    { id: 'contact', name: 'ข้อมูลติดต่อ' },
    { id: 'teaching', name: 'การสอน' },
    { id: 'education', name: 'วุฒิการศึกษา' },
    { id: 'story', name: 'เรื่องราวของคุณ' },
    { id: 'wishes', name: 'งานที่มองหาและเอกสาร' },
] as const;
export type ProfilePart = typeof profileParts[number]['id'];
export const isProfilePart = (value: unknown): value is ProfilePart => profileParts.some(part => part.id === value);

type Counted = Pick<Profile, 'phone' | 'province' | 'subject_id' | 'level' | 'university' | 'degree' | 'headline' | 'summary' | 'experience' | 'skills' | 'expected_salary' | 'resume_id' | 'portfolio_url'>;
/** What counts towards a complete profile, by the part of the form that asks for it. */
const counted: Record<ProfilePart, (p: Counted) => unknown[]> = {
    contact: p => [p.phone, p.province],
    teaching: p => [p.subject_id, p.level],
    education: p => [p.university, p.degree],
    story: p => [p.headline, p.summary, p.experience, p.skills !== '[]'],
    wishes: p => [p.expected_salary, p.resume_id || p.portfolio_url],
};
export interface ProfileSection { id: ProfilePart; name: string; filled: number; total: number }
export function profileSections(p: Counted | null): ProfileSection[] {
    return profileParts.map(({ id, name }) => {
        const answers = p ? counted[id](p) : [];
        return { id, name, filled: answers.filter(Boolean).length, total: counted[id]({} as Counted).length };
    });
}
export const isPartDone = (section: ProfileSection) => section.filled === section.total;
/** Where the form opens: the first part with something left to fill, or the start of a finished profile. */
export const firstOpenPart = (p: Counted | null): ProfilePart => profileSections(p).find(section => !isPartDone(section))?.id ?? 'contact';

/** The answers as the form holds them: text as it was typed, lists as lists. */
export interface ProfileValues {
    phone: string; province: string;
    subject_id: string; level: string; years: string;
    degree: string; university: string; major: string; license: string; license_expires: string;
    headline: string; summary: string; experience: string; skills: string[];
    expected_salary: string; preferred_provinces: string[]; resume_id: string | null; portfolio_url: string; open_to_work: boolean; discoverable: boolean;
}
const fieldsOf: Record<ProfilePart, (keyof ProfileValues)[]> = {
    contact: ['phone', 'province'],
    teaching: ['subject_id', 'level', 'years'],
    education: ['degree', 'university', 'major', 'license', 'license_expires'],
    story: ['headline', 'summary', 'experience', 'skills'],
    wishes: ['expected_salary', 'preferred_provinces', 'resume_id', 'portfolio_url', 'open_to_work', 'discoverable'],
};
export const partOfField = (field: keyof ProfileValues): ProfilePart => profileParts.find(part => fieldsOf[part.id].includes(field))!.id;

export function profileValues(p: Profile | null): ProfileValues {
    return {
        phone: p?.phone ?? '', province: p?.province ?? '',
        subject_id: p?.subject_id ?? '', level: p?.level ?? '', years: String(p?.years ?? 0),
        degree: p?.degree ?? '', university: p?.university ?? '', major: p?.major ?? '', license: p?.license || 'NONE', license_expires: p?.license_expires ?? '',
        headline: p?.headline ?? '', summary: p?.summary ?? '', experience: p?.experience ?? '', skills: json<string[]>(p?.skills, []),
        expected_salary: p?.expected_salary == null ? '' : String(p.expected_salary), preferred_provinces: json<string[]>(p?.preferred_provinces, []), resume_id: p?.resume_id ?? null, portfolio_url: p?.portfolio_url ?? '',
        open_to_work: !!(p?.open_to_work ?? 1), discoverable: !!p?.discoverable,
    };
}

/** An expiry date means something only to a teacher who has, or had, a licence. */
export const hasLicense = (license: string) => license === 'VALID' || license === 'EXPIRED';

/** The answers as the server takes them. */
export function profilePayload(values: ProfileValues) {
    const text = (value: string) => value.trim();
    return {
        ...values,
        phone: text(values.phone), headline: text(values.headline), summary: text(values.summary), experience: text(values.experience),
        university: text(values.university), major: text(values.major), portfolio_url: text(values.portfolio_url),
        years: text(values.years) ? Number(values.years) : NaN,
        expected_salary: text(values.expected_salary) ? Number(values.expected_salary) : null,
        license_expires: hasLicense(values.license) && values.license_expires || null,
    };
}
/** The answers as they come back once saved, so what the form holds and what the server has are the same again. */
export function tidied(values: ProfileValues): ProfileValues {
    const saved = profilePayload(values);
    return { ...saved, years: String(saved.years), expected_salary: String(saved.expected_salary ?? ''), license_expires: saved.license_expires ?? '' };
}
/** The answers as the completeness rules read them, before they are saved. */
export const asProfile = (values: ProfileValues): Counted => {
    const { skills, ...payload } = profilePayload(values);
    return { ...payload, skills: JSON.stringify(skills) };
};

export type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;
const wholeNumber = (value: string, max: number) => /^\d+$/.test(value.trim()) && Number(value) <= max;
/** What has to change before the profile can be saved, in the order of the form. The server checks again (`profileSchema`). */
export function profileErrors(values: ProfileValues): ProfileErrors {
    const phone = values.phone.trim(), link = values.portfolio_url.trim();
    const checks: [keyof ProfileValues, string | false][] = [
        ['phone', !phone ? 'กรอกเบอร์โทรศัพท์ เช่น 081 234 5678' : !/^[0-9+\- ]{9,20}$/.test(phone) && 'เบอร์โทรศัพท์ต้องมีอย่างน้อย 9 หลัก และใช้ได้เฉพาะตัวเลข'],
        ['province', !provinces.includes(values.province) && 'เลือกจังหวัดที่คุณอยู่'],
        ['subject_id', !values.subject_id && 'เลือกกลุ่มสาระที่คุณสอน'],
        ['level', !levels.includes(values.level) && 'เลือกระดับชั้นที่อยากสอน'],
        ['years', !wholeNumber(values.years, 60) && 'กรอกจำนวนปีเป็นตัวเลข 0 ถึง 60'],
        ['degree', !values.degree && 'เลือกระดับการศึกษาสูงสุด'],
        ['university', !values.university.trim() && 'กรอกชื่อมหาวิทยาลัยหรือสถาบัน'],
        ['expected_salary', !!values.expected_salary.trim() && !wholeNumber(values.expected_salary, 500000) && 'กรอกเงินเดือนเป็นตัวเลข ไม่เกิน 500,000 บาท'],
        ['portfolio_url', !!link && !(/^https?:\/\//.test(link) && URL.canParse(link)) && 'ใส่ลิงก์เต็มที่ขึ้นต้นด้วย https://'],
    ];
    return Object.fromEntries(checks.filter(([, message]) => message)) as ProfileErrors;
}

export const MAX_TAGS = 30;
/** The list with what was typed added to it; commas separate several. A repeat is dropped, whatever its case. */
export function withTag(tags: string[], typed: string) {
    const next = [...tags];
    for (const tag of typed.split(',').map(part => part.trim().slice(0, 200)).filter(Boolean))
        if (next.length < MAX_TAGS && !next.some(old => old.toLowerCase() === tag.toLowerCase()))
            next.push(tag);
    return next;
}
/** The skills these jobs ask for, most asked first, whatever their case. */
export function commonSkills(jobs: { skills: string }[], limit: number) {
    const counts = new Map<string, { name: string; count: number }>();
    for (const name of jobs.flatMap(job => json<string[]>(job.skills, []))) {
        const key = name.toLowerCase(), found = counts.get(key);
        counts.set(key, { name: found?.name ?? name, count: (found?.count ?? 0) + 1 });
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'th')).slice(0, limit).map(skill => skill.name);
}
