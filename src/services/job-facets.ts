import { countJobs } from '../repositories/index.ts';
import type { JobFilters } from '../repositories/index.ts';
import { salarySteps } from '../lib/job-search.ts';
import { jobTypes, levels, schoolTypes } from '../messages/th.ts';

/** How many openings each option of the job filters would show, with every other filter kept as it is. */
export type JobFacets = {
    /** With no subject chosen. */
    anySubject: number;
    subject: Record<string, number>;
    level: Record<string, number>;
    type: Record<string, number>;
    schoolType: Record<string, number>;
    /** For teachers without experience. */
    experience: number;
    /** Without a teaching licence. */
    license: number;
    /** Openings by where their pay starts: below the first of `salarySteps`, then from each step up to the next. */
    salary: number[];
};

export async function jobFacets(filters: JobFilters, subjects: readonly string[]): Promise<JobFacets> {
    const searches: JobFilters[] = [];
    /** Puts a search in the one query below and returns where its number will be. */
    const ask = (changes: JobFilters) => searches.push({ ...filters, ...changes }) - 1;
    const asked = {
        anySubject: ask({ subject: '' }),
        subject: subjects.map(subject => [subject, ask({ subject })] as const),
        level: levels.map(level => [level, ask({ level })] as const),
        type: jobTypes.map(type => [type, ask({ type })] as const),
        schoolType: schoolTypes.map(schoolType => [schoolType, ask({ schoolType })] as const),
        experience: ask({ experience: 'new' }),
        license: ask({ license: 'no' }),
        // From this pay up. The 1 finds every opening that says what it pays.
        salary: [1, ...salarySteps].map(salary => ask({ salary: String(salary), mayPay: '' })),
    };
    const counts = await countJobs(searches);
    const named = (options: readonly (readonly [string, number])[]) => Object.fromEntries(options.map(([option, at]) => [option, counts[at]]));
    return {
        anySubject: counts[asked.anySubject],
        subject: named(asked.subject),
        level: named(asked.level),
        type: named(asked.type),
        schoolType: named(asked.schoolType),
        experience: counts[asked.experience],
        license: counts[asked.license],
        salary: asked.salary.map((at, step) => counts[at] - (step + 1 < asked.salary.length ? counts[asked.salary[step + 1]] : 0)),
    };
}
