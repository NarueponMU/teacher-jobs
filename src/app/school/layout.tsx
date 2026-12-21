import { requireUser } from '@/lib/session';
import { PortalLayout } from '@/components/layouts';
export default async function Layout({ children }: {
    children: React.ReactNode;
}) { return <PortalLayout user={await requireUser('SCHOOL')}>{children}</PortalLayout>; }
