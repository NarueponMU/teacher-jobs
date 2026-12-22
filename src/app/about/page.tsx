import { currentUser } from '@/lib/session';
import { PublicLayout } from '@/components/layouts';
import { AboutView } from '@/components/about-view';
export const metadata = { title: 'รู้จัก TeachMatch' };
export default async function Page() { return <PublicLayout user={await currentUser()}><AboutView /></PublicLayout>; }
