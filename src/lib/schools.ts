import type { JobView, School } from '@/lib/types';
import { levels, schoolTypes } from '../messages/th.ts';
import { listOf } from './job-search.ts';
import { searchTerms } from './search-terms.ts';

export type SchoolOpenings = { count: number; subjects: string[] };

/** Open positions per school, with the subjects they are for (each once, in posting order). */
export function openingsBySchool(jobs: readonly Pick<JobView, 'school_id' | 'subject_name'>[]) {
    const openings = new Map<string, SchoolOpenings>();
    for (const job of jobs) {
        const entry = openings.get(job.school_id) ?? { count: 0, subjects: [] };
        entry.count += 1;
        if (job.subject_name && !entry.subjects.includes(job.subject_name))
            entry.subjects.push(job.subject_name);
        openings.set(job.school_id, entry);
    }
    return openings;
}

/** What a school search looks in. */
export const schoolTexts = (school: Pick<School, 'name' | 'province' | 'district' | 'school_type'>) => [school.name, school.province, school.district, school.school_type];

/** Whether each word of the search is somewhere in the school's name, area or type. */
export function matchesSchool(school: Parameters<typeof schoolTexts>[0], q: string) {
    const texts = schoolTexts(school).map(text => text.toLowerCase());
    return searchTerms(q).every(names => names.some(name => texts.some(text => text.includes(name))));
}

/** An open position, as much of it as a school's card shows. */
export type Opening = Pick<JobView, 'id' | 'school_id' | 'subject_id' | 'subject_name' | 'level' | 'salary_min' | 'closes_at'>;
/** A school with its open positions, the one that closes soonest first. */
export type HiringSchool = { school: School; openings: readonly Opening[] };
export type SchoolFilters = {
    q?: string;
    province?: string;
    /** The type, subject and level may each hold several values, separated by commas; any of them will do. */
    type?: string;
    subject?: string;
    level?: string;
    /** "now" keeps the schools with an open position. */
    hiring?: string;
    sort?: string;
};

/** Whether the value is one of a filter's, or the filter is not used. */
const allows = (filter: string | undefined, value: string) => {
    const chosen = listOf(filter);
    return !chosen.length || chosen.includes(value);
};
const isWanted = (opening: Opening, { subject, level }: SchoolFilters) => allows(subject, opening.subject_id) && allows(level, opening.level);
const fits = ({ school, openings }: HiringSchool, filters: SchoolFilters) => allows(filters.type, school.school_type)
    && (filters.hiring !== 'now' || openings.length > 0)
    && (!listOf(filters.subject).length && !listOf(filters.level).length || openings.some(opening => isWanted(opening, filters)));
const found = (schools: readonly HiringSchool[], { q = '', province }: SchoolFilters) =>
    schools.filter(({ school }) => (!province || school.province === province) && matchesSchool(school, q));

const byName = (a: HiringSchool, b: HiringSchool) => a.school.name.localeCompare(b.school.name, 'th');
/** A school with nothing open closes last. */
const closing = ({ openings }: HiringSchool) => openings.length ? Math.min(...openings.map(opening => Date.parse(opening.closes_at))) : Number.MAX_VALUE;
const byClosing = (a: HiringSchool, b: HiringSchool) => closing(a) - closing(b);
const byOpenings = (a: HiringSchool, b: HiringSchool) => b.openings.length - a.openings.length;

/** The schools that pass every filter: those with the most openings first, unless another order is asked for. */
export function searchSchools(schools: readonly HiringSchool[], filters: SchoolFilters): HiringSchool[] {
    const order = filters.sort === 'name' ? [byName] : filters.sort === 'closing' ? [byClosing, byName] : [byOpenings, byClosing, byName];
    return found(schools, filters).filter(school => fits(school, filters))
        .sort((a, b) => order.reduce((sum, compare) => sum || compare(a, b), 0));
}

/** How many schools each option of the filters would show by itself, with every other filter kept as it is. */
export type SchoolFacets = {
    /** With no type chosen. */
    anyType: number;
    type: Record<string, number>;
    subject: Record<string, number>;
    level: Record<string, number>;
    hiring: number;
};
export function schoolFacets(schools: readonly HiringSchool[], filters: SchoolFilters, subjects: readonly string[]): SchoolFacets {
    const here = found(schools, filters);
    const count = (changes: SchoolFilters) => here.filter(school => fits(school, { ...filters, ...changes })).length;
    const each = (key: 'type' | 'subject' | 'level', options: readonly string[]) => Object.fromEntries(options.map(option => [option, count({ [key]: option })]));
    return { anyType: count({ type: '' }), type: each('type', schoolTypes), subject: each('subject', subjects), level: each('level', levels), hiring: count({ hiring: 'now' }) };
}

/** A subject a school is hiring for, with every opening in it. */
export type Room = Pick<Opening, 'subject_id' | 'subject_name'> & { openings: Opening[]; wanted: boolean };
/** One room for each subject: those that were asked for first, then those that close soonest. */
export function roomsOf(openings: readonly Opening[], filters: SchoolFilters): Room[] {
    const rooms = new Map<string, Room>();
    for (const opening of openings.toSorted((a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at))) {
        const { subject_id, subject_name } = opening;
        const room = rooms.get(subject_id) ?? { subject_id, subject_name, openings: [], wanted: false };
        room.openings.push(opening);
        room.wanted ||= isWanted(opening, filters);
        rooms.set(subject_id, room);
    }
    return [...rooms.values()].sort((a, b) => Number(b.wanted) - Number(a.wanted));
}

const thaiWords = new Intl.Segmenter('th', { granularity: 'word' });
const PREFIX = 'โรงเรียน';
const afterPrefix = (name: string) => name.startsWith(PREFIX) ? name.slice(PREFIX.length) : name;
/** The kind of school in a word, which is also what gives its roof the colour (`[data-kind]`). */
export const kindOf = afterPrefix;
const wordsOf = (name: string) => [...thaiWords.segment(name)].filter(part => part.isWordLike);

/** What the database gives every school that signs up. */
const DEFAULT_INITIALS = 'TM';
/** A school's initials, made from its name when it has none of its own. */
export function monogram({ name, initials }: Pick<School, 'name' | 'initials'>) {
    if (initials !== DEFAULT_INITIALS)
        return initials;
    // Every school is a "โรงเรียน", so that says nothing. The first consonant counts: "เ" of "เมเปิล" is a vowel.
    const letters = wordsOf(afterPrefix(name).trim() || name).flatMap(part => part.segment.match(/[ก-ฮA-Za-z0-9]/)?.[0] ?? []);
    return letters.slice(0, 2).join('').toUpperCase() || initials;
}

/** How many letters stand side by side: Thai vowels and tone marks above and below the line take no room of their own. */
const lengthOnLine = (text: string) => text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length;
/** This many letters fit on one line of the narrowest card. */
const HELD = 14;
/**
 * From where a school's name should not break. Browsers know few names, so they would split one inside a word
 * ("เมเปิ|ลนานาชาติ"): a short Thai name breaks only after "โรงเรียน", and any other keeps its last word whole.
 */
export function unbrokenFrom(name: string) {
    const rest = afterPrefix(name);
    if (/^[\u0E00-\u0E7F]+$/.test(rest) && lengthOnLine(rest) <= HELD)
        return name.length - rest.length;
    const last = wordsOf(name).at(-1);
    return last && lengthOnLine(name.slice(last.index)) <= HELD ? last.index : name.length;
}
