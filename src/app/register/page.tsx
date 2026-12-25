import { RegisterForm } from '@/components/register-form';
import { AuthLayout } from '@/components/auth-layout';
import { requireVisitor } from '@/lib/session';
export const metadata = { title: 'สร้างบัญชี' };
export default async function Register({ searchParams }: {
    searchParams: Promise<{
        role?: string;
        next?: string;
        save?: string;
    }>;
}) {
    const params = await searchParams;
    await requireVisitor(params.next);
    return <AuthLayout><RegisterForm initialRole={params.role} next={params.next} save={params.save}/></AuthLayout>;
}
