import { requireUser } from '@/lib/session';
import { ApplicationDetail } from '@/components/application-detail';
export default async function Detail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const { id } = await params;
    return <ApplicationDetail user={await requireUser('SCHOOL', `/school/applicants/${id}`)} id={id}/>;
}
