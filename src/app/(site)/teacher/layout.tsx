import { requireUser } from '@/lib/session';
import { PortalLayout } from '@/components/layouts';
export default async function Layout({ children }: {
    children: React.ReactNode;
}) { await requireUser('TEACHER'); return <PortalLayout>{children}</PortalLayout>; }
