import { currentUser } from '@/lib/session';
import { PublicLayout } from '@/components/layouts';
import { ForSchoolsContent } from '@/components/information-pages';
export const metadata = { title: 'สำหรับโรงเรียน' };
export default async function Page() { return <PublicLayout user={await currentUser()}><ForSchoolsContent /></PublicLayout>; }
