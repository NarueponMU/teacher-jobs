import { requireUser } from '@/lib/session';
import { ApplicationDetail } from '@/components/application-detail';
export default async function Detail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) { return <ApplicationDetail user={await requireUser('SCHOOL')} id={(await params).id}/>; }
