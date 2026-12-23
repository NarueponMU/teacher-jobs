import { currentUser } from '@/lib/session';
import { getProfile, getSavedIds, getSubjects, listJobs, listSchools } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { HomeView } from '@/components/home-view';
import type { HomeSearch } from '@/components/home-view';

export default async function Home({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { q, province } = await searchParams;
    const search: HomeSearch = {};
    if (typeof q === 'string' && q.trim())
        search.q = q;
    if (typeof province === 'string' && province)
        search.province = province;
    const user = await currentUser();
    const teacher = user?.role === 'TEACHER' ? user : null;
    const [jobs, found, schools, subjects, profile, saved] = await Promise.all([
        listJobs(),
        search.q || search.province ? listJobs(search) : undefined,
        listSchools(),
        getSubjects(),
        teacher && getProfile(teacher.id),
        teacher ? getSavedIds(teacher.id) : [] as string[],
    ]);
    return <PublicLayout>
        <HomeView jobs={jobs} found={found} search={search} schools={schools} subjects={subjects} profile={profile} saved={saved} loggedIn={!!teacher}/>
    </PublicLayout>;
}
