import { cache } from 'react';
import { DemoBanner } from '@/components/layouts';
import { SiteHeader } from '@/components/navigation';
import { currentUser } from '@/lib/session';
import { getNotifications } from '@/repositories';

// Next renders the root not-found along with every page, and that holds this layout too:
// memoized per request, the bar's queries still run once.
const barData = cache(async () => {
    const user = await currentUser();
    const unread = user ? (await getNotifications(user.id)).filter(n => !n.is_read).length : 0;
    return { user: user && { name: user.name, role: user.role }, unread };
});

/** Every page except sign-in and sign-up. The bar lives here so it stays on screen from page to page. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
    return <><DemoBanner/><SiteHeader {...await barData()}/>{children}</>;
}
