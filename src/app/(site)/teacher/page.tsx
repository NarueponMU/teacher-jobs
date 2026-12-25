import { requireUser } from '@/lib/session';
import { getProfile, getSavedIds, listJobs, teacherApplications } from '@/repositories';
import { listInterviews } from '@/components/portal-widgets';
import { JourneyPanel, MatchingJobs, SentAndUpcoming } from '@/components/teacher-overview';
import { matchJob } from '@/services/matching';
import { teacherJourney } from '@/services/journey';
import { courtesyName } from '@/lib/format';

export default async function TeacherDashboard() {
    const user = await requireUser('TEACHER', '/teacher');
    const [profile, applications, saved, openings, interviews] = await Promise.all([getProfile(user.id), teacherApplications(user.id), getSavedIds(user.id), listJobs(), listInterviews(user)]);
    // Before the teacher has said what they teach, a score would be made of nothing: the newest jobs come first, without one.
    const matched = profile?.subject_id ? profile : null;
    const jobs = openings.map(job => ({ job, score: matchJob(matched, job)?.score ?? 0 })).sort((a, b) => b.score - a.score).map(({ job }) => job);
    const journey = teacherJourney({ profile, jobs, saved, applications, interviews });
    return <>
        <JourneyPanel greeting={`สวัสดี ${courtesyName(user.name)}`} journey={journey} profile={profile}/>
        <MatchingJobs journey={journey} total={jobs.length} profile={matched} saved={saved}/>
        <SentAndUpcoming applications={applications} upcoming={journey.upcoming} openings={journey.open.length > 0}/>
    </>;
}
