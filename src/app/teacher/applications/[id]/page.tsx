import { requireUser } from '@/lib/session';
import { ApplicationDetail } from '@/components/application-detail';
export default async function Detail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) { const user = await requireUser('TEACHER'); return <ApplicationDetail user={user} id={(await params).id}/>; }
