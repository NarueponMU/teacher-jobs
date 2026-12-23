import type { JobView, School } from '@/lib/types';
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
