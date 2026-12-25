import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sessionUser } from '../services/auth';
import { menuFor } from './navigation';
import { safeReturn, signInHref } from './sign-in';
import type { Role } from './types';
// Memoized per server render: portal layouts and pages both ask for the user, and
// without this each call repeats the session and user queries.
export const currentUser = cache(async () => sessionUser((await cookies()).get('tm_session')?.value));
/** `from` is the page that asks, for whoever has to sign in first to come back to. */
export async function requireUser(role?: Role, from?: string) {
    const user = await currentUser();
    if (!user)
        redirect(from ? signInHref('/login', from) : '/login');
    if (role && user.role !== role)
        redirect(menuFor(user.role).home);
    return user;
}
/** For sign-in and sign-up: whoever is signed in already goes on to `next`, or to their own first page. */
export async function requireVisitor(next?: unknown) {
    const user = await currentUser();
    if (user)
        redirect(safeReturn(next) ?? menuFor(user.role).home);
}
