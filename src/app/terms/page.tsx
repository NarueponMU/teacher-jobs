import { currentUser } from '@/lib/session';
import { PublicLayout } from '@/components/layouts';
import { TermsContent } from '@/components/information-pages';
export const metadata = { title: 'เงื่อนไขการใช้งาน' };
export default async function Page() { return <PublicLayout user={await currentUser()}><TermsContent /></PublicLayout>; }
