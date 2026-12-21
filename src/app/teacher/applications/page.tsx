import { requireUser } from '@/lib/session';
import { teacherApplications } from '@/repositories';
import { ApplicationTable } from '@/components/portal-widgets';
import { PageHeading } from '@/components/ui';
export default async function Applications() { const user = await requireUser('TEACHER'); const applications = await teacherApplications(user.id); return <><PageHeading eyebrow="EVERY STEP, IN ONE PLACE" title="ใบสมัครของฉัน" description="ติดตามความคืบหน้าและการตอบกลับจากโรงเรียน"/><ApplicationTable applications={applications}/></>; }
