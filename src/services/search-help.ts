import { countJobs, listJobs } from '../repositories/index.ts';
import type { JobFilters } from '../repositories/index.ts';
import { waysToTry } from '../lib/job-search.ts';
import type { OpenWay } from '../lib/job-search.ts';
import { correctedQuery } from '../lib/search-terms.ts';

/** For a search that found nothing: how many jobs are open at all, and which changes would find some of them. */
export async function searchHelp(filters: JobFilters) {
    const openings = await listJobs();
    const words = [...new Set(openings.flatMap(job => [job.title, job.school_name, job.subject_name, job.level, job.province, job.district]))];
    const corrected = correctedQuery(filters.q ?? '', words);
    const ways = openings.length ? waysToTry({ ...filters }, corrected) : [];
    const counts = await countJobs(ways.map(way => ({ ...filters, ...way.changes })));
    const open: OpenWay[] = ways.map((way, index) => ({ ...way, count: counts[index] })).filter(way => way.count > 0);
    return { total: openings.length, corrected: open.some(way => way.changes.q === corrected) ? corrected : undefined, ways: open.slice(0, 4) };
}
