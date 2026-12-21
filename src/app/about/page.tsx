import { currentUser } from '@/lib/session';
import { PublicLayout } from '@/components/layouts';
import { AboutContent } from '@/components/information-pages';
export const metadata = { title: 'รู้จัก TeachMatch' };
export default async function Page() { return <PublicLayout user={await currentUser()}><AboutContent /></PublicLayout>; }
