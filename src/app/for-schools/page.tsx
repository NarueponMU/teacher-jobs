import { currentUser } from '@/lib/session';
import { PublicLayout } from '@/components/layouts';
import { ForSchoolsView } from '@/components/for-schools-view';
export const metadata = { title: 'สำหรับโรงเรียน' };
export default async function Page() { return <PublicLayout user={await currentUser()}><ForSchoolsView /></PublicLayout>; }
