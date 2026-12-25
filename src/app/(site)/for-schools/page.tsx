import { PublicLayout } from '@/components/layouts';
import { ForSchoolsView } from '@/components/for-schools-view';
import { currentUser } from '@/lib/session';
export const metadata = { title: 'สำหรับโรงเรียน' };
export default async function Page() { return <PublicLayout><ForSchoolsView viewer={(await currentUser())?.role}/></PublicLayout>; }
