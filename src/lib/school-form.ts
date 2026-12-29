import type { School } from './types.ts';
import { provinces, schoolTypes } from '../messages/th.ts';

/** The answers of the school's profile as the form holds them, and as the server takes them (`schoolSchema`). */
export type SchoolValues = Pick<School, 'name' | 'school_type' | 'province' | 'district' | 'website' | 'about' | 'benefits'>;
export type SchoolField = keyof SchoolValues;

/** What each field is called where there is only room for its name. */
export const schoolFieldNames: Record<SchoolField, string> = {
    name: 'ชื่อโรงเรียน', school_type: 'ประเภทโรงเรียน', province: 'จังหวัด', district: 'อำเภอหรือเขต', website: 'เว็บไซต์', about: 'คำแนะนำโรงเรียน', benefits: 'สวัสดิการ',
};

export const schoolValues = (school: School | null): SchoolValues => ({
    name: school?.name ?? '', school_type: school?.school_type ?? '', province: school?.province ?? '', district: school?.district ?? '',
    website: school?.website ?? '', about: school?.about ?? '', benefits: school?.benefits ?? '',
});

/** Ways to start telling about a school: what teachers wonder, and the first words of the answer. */
export const storyOpenings = [
    { ask: 'นักเรียนเป็นอย่างไร', words: 'นักเรียนของเรา' },
    { ask: 'บรรยากาศในห้องเรียน', words: 'ห้องเรียนของเรา' },
    { ask: 'ครูทำงานด้วยกันอย่างไร', words: 'ครูที่นี่ทำงานด้วยกัน' },
    { ask: 'ดูแลครูใหม่อย่างไร', words: 'ครูใหม่จะได้' },
];
/** The text without first words that nobody went on from: they say nothing, so they neither count nor get saved. */
export const toldIn = (about: string) => about.split('\n').filter(line => !storyOpenings.some(({ words }) => words === line.trim())).join('\n').trim();
/** The shortest description the server accepts. */
export const MIN_ABOUT = 20;

/** People type the address the way they say it: `www.school.ac.th`. */
export function linkFrom(typed: string) {
    const link = typed.trim();
    return !link || /^[a-z][a-z\d+.-]*:\/\//i.test(link) ? link : `https://${link}`;
}
const isWebsite = (link: string) => /^https?:\/\//i.test(link) && URL.canParse(link) && new URL(link).hostname.includes('.');

export const schoolPayload = (values: SchoolValues): SchoolValues => ({
    name: values.name.trim(), school_type: values.school_type, province: values.province, district: values.district.trim(),
    website: linkFrom(values.website), about: toldIn(values.about), benefits: values.benefits.trim(),
});

export type SchoolErrors = Partial<Record<SchoolField, string>>;
/** What has to change before the profile can be saved, in the order of the form. The server checks again. */
export function schoolErrors(values: SchoolValues): SchoolErrors {
    const { name, district, website, about } = schoolPayload(values);
    const checks: [SchoolField, string | false][] = [
        ['name', name.length < 3 && 'กรอกชื่อโรงเรียนอย่างน้อย 3 ตัวอักษร'],
        ['school_type', !schoolTypes.includes(values.school_type) && 'เลือกประเภทโรงเรียน'],
        ['district', !district && 'กรอกอำเภอหรือเขตที่โรงเรียนตั้งอยู่'],
        ['province', !provinces.includes(values.province) && 'เลือกจังหวัดที่โรงเรียนตั้งอยู่'],
        ['website', !!website && !isWebsite(website) && 'ใส่ที่อยู่เว็บไซต์ เช่น www.school.ac.th'],
        ['about', about.length < MIN_ABOUT && (about ? `เล่าเพิ่มอีก ${MIN_ABOUT - about.length} ตัวอักษร` : `เล่าถึงโรงเรียนอย่างน้อย ${MIN_ABOUT} ตัวอักษร`)],
    ];
    return Object.fromEntries(checks.filter(([, message]) => message)) as SchoolErrors;
}

/** What many schools offer, to choose with one press. */
export const commonBenefits = ['ประกันสังคม', 'ประกันสุขภาพ', 'กองทุนสำรองเลี้ยงชีพ', 'อาหารกลางวัน', 'ที่พักครู', 'รถรับส่ง', 'ทุนพัฒนาบุคลากร', 'ส่วนลดค่าเรียนบุตร', 'ทุนศึกษาต่อ', 'โบนัสประจำปี', 'หยุดช่วงปิดเทอม', 'ชุดเครื่องแบบ'] as const;
/** The benefits are kept as text, one to a line. */
export const benefitsIn = (text: string) => [...new Set(text.split('\n').map(line => line.trim()).filter(Boolean))];
/** The text with these benefits added. What stands there already stays as it was written. */
export const withBenefits = (text: string, added: string) => {
    const present = benefitsIn(text), fresh = benefitsIn(added).filter(benefit => !present.includes(benefit));
    return fresh.length ? [...(text.trim() ? [text.trimEnd()] : []), ...fresh].join('\n') : text;
};
export const withoutBenefit = (text: string, benefit: string) => text.split('\n').filter(line => line.trim() !== benefit).join('\n');
