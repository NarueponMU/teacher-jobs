import { currentUser } from '@/lib/session';
import { PublicLayout } from '@/components/layouts';
import { PrivacyContent } from '@/components/information-pages';
export const metadata = { title: 'ความเป็นส่วนตัว' };
export default async function Page() { return <PublicLayout user={await currentUser()}><PrivacyContent /></PublicLayout>; }
