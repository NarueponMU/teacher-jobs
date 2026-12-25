import { AuthForm } from '@/components/auth-form';
import { AuthLayout } from '@/components/auth-layout';
import { requireVisitor } from '@/lib/session';
export const metadata = { title: 'เข้าสู่ระบบ' };
export default async function Login({ searchParams }: {
    searchParams: Promise<{
        next?: string;
        save?: string;
    }>;
}) {
    const params = await searchParams;
    await requireVisitor(params.next);
    return <AuthLayout><AuthForm next={params.next} save={params.save} allowDemoAccounts={process.env.VERCEL !== '1'}/></AuthLayout>;
}
