import { DemoBanner } from '@/components/layouts';
import { SiteHeader } from '@/components/navigation';
import { currentUser } from '@/lib/session';
import { getNotifications } from '@/repositories';

/** Every page except sign-in and sign-up. The bar lives here so it stays on screen from page to page. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
    const user = await currentUser();
    const unread = user ? (await getNotifications(user.id)).filter(n => !n.is_read).length : 0;
    return <><DemoBanner/><SiteHeader user={user && { name: user.name, role: user.role }} unread={unread}/>{children}</>;
}
