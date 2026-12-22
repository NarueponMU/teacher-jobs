import type { JobView } from '@/lib/types';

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

/** Query parameters, besides the search text, that narrow the school directory. */
export const schoolFilterKeys = ['province', 'type'] as const;
