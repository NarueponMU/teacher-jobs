import { PortalLayout } from '@/components/layouts';
/** Every page below asks for a teacher's account itself (`requireUser`), because only the page knows where to come back to. */
export default function Layout({ children }: {
    children: React.ReactNode;
}) { return <PortalLayout>{children}</PortalLayout>; }
