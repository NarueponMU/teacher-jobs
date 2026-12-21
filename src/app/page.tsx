import { currentUser } from '@/lib/session';
import { getProfile, getSavedIds, getSubjects, listJobs, listSchools } from '@/repositories';
import { PublicLayout } from '@/components/layouts';
import { HomeView } from '@/components/home-view';
export default async function Home() { const user = await currentUser(); const [jobs, schools, subjects, profile, saved] = await Promise.all([listJobs(), listSchools(), getSubjects(), user?.role === 'TEACHER' ? getProfile(user.id) : null, user?.role === 'TEACHER' ? getSavedIds(user.id) : [] as string[]]); return <PublicLayout user={user}><HomeView jobs={jobs} schools={schools} subjects={subjects} profile={profile} saved={saved} loggedIn={user?.role === 'TEACHER'}/></PublicLayout>; }
