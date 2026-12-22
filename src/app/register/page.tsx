import { RegisterForm } from '@/components/register-form';
import { AuthLayout } from '@/components/auth-layout';
export const metadata = { title: 'สร้างบัญชี' };
export default async function Register({ searchParams }: {
    searchParams: Promise<{
        role?: string;
    }>;
}) { const params = await searchParams; return <AuthLayout><RegisterForm initialRole={params.role}/></AuthLayout>; }
