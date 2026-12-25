import { requireUser } from '@/lib/session';
import { teacherApplications } from '@/repositories';
import { ApplicationTable } from '@/components/portal-widgets';
import { PageHeading, ApplicationTabs } from '@/components/ui';
export default async function Applications() { const user = await requireUser('TEACHER', '/teacher/applications'); const applications = await teacherApplications(user.id); return <><PageHeading title="ใบสมัครของฉัน" description="ติดตามความคืบหน้าและการตอบกลับจากโรงเรียน"/><ApplicationTabs current="/teacher/applications"/><ApplicationTable applications={applications}/></>; }
