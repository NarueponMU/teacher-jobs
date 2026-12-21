import { isIP } from 'node:net';
/** Rate-limit bucket shared by every request whose client address cannot be trusted. */
export const UNIDENTIFIED_CLIENT = 'unidentified';
/**
 * Identifies the client behind a request for rate limiting.
 *
 * X-Forwarded-For is client-controlled unless a reverse proxy rewrites it, so it is read only with
 * TRUST_PROXY=true: the app must sit behind exactly one proxy (such as Vercel) that sets or appends
 * the header. Only the last entry, which that proxy added, is used. Anything else falls back to
 * the shared UNIDENTIFIED_CLIENT bucket.
 */
export function clientKey(headers: Headers, env: Record<string, string | undefined> = process.env): string {
    if (env.TRUST_PROXY !== 'true')
        return UNIDENTIFIED_CLIENT;
    const address = headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? '';
    return normalizeAddress(address) ?? UNIDENTIFIED_CLIENT;
}
function normalizeAddress(address: string) {
    const version = isIP(address);
    if (version === 4)
        return address;
    if (version !== 6)
        return null;
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped)
        return mapped[1];
    // One IPv6 subscriber is normally given a whole /64, so the prefix is the client.
    return ipv6Groups(address).slice(0, 4).join(':') + '::/64';
}
function ipv6Groups(address: string) {
    const groups = (part: string) => part ? part.split(':').flatMap(group => group.includes('.') ? ['0', '0'] : [group]) : [];
    const [head, tail] = address.split('::');
    const left = groups(head), right = tail === undefined ? [] : groups(tail);
    const middle = Array<string>(8 - left.length - right.length).fill('0');
    return [...left, ...middle, ...right].map(group => parseInt(group, 16).toString(16));
}
