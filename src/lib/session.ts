import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sessionUser } from '../services/auth';
import type { Role } from './types';
export async function currentUser() { return sessionUser((await cookies()).get('tm_session')?.value); }
export async function requireUser(role?: Role) {
    const user = await currentUser();
    if (!user)
        redirect('/login');
    if (role && user.role !== role)
        redirect(user.role === 'TEACHER' ? '/teacher' : user.role === 'SCHOOL' ? '/school' : '/admin');
    return user;
}
