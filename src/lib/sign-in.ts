/** `next` when it is an address on this site, to go back to after signing in; anything else is undefined. */
export function safeReturn(next: unknown): string | undefined {
    const site = 'https://this.site.invalid';
    if (typeof next !== 'string' || !next.startsWith('/') || !URL.canParse(next, site))
        return undefined;
    // Parsed the way a browser would, which skips tabs and reads a backslash as a slash.
    const url = new URL(next, site);
    return url.origin === site && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : undefined;
}

/** Where to sign in or up and then go back to `next`, having saved the job `save` if there is one. */
export const signInHref = (page: '/login' | '/register', next: string, save?: string) => `${page}?${new URLSearchParams({ next, ...(save ? { save } : {}) })}`;
