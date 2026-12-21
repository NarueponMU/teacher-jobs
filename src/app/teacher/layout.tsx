import { requireUser } from '@/lib/session';
import { PortalLayout } from '@/components/layouts';
export default async function Layout({ children }: {
    children: React.ReactNode;
}) { const user = await requireUser('TEACHER'); return <PortalLayout user={user}>{children}</PortalLayout>; }
