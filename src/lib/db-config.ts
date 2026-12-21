import { SUPABASE_ROOT_CA_2021 } from './supabase-ca.ts';
// node-postgres settings from the environment. Supabase signs its certificates with its own
// CA, so Supabase hosts are verified against the bundled Supabase root (DATABASE_CA_CERT
// overrides it, for Supabase or any other provider with a private CA). On Vercel a plaintext
// connection is refused rather than used silently, because Supabase also accepts those.
type DatabaseEnv = Record<string, string | undefined>;
export type PoolTarget = { connectionString: string; ssl?: { ca: string; rejectUnauthorized: true } };
// TLS settings in the URL would override the ssl option (pg applies the URL last).
const URL_TLS_PARAMS = ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'uselibpqcompat'];
export function postgresPoolConfig(env: DatabaseEnv = process.env): PoolTarget {
    const url = env.DATABASE_URL;
    if (!url)
        throw new Error('DATABASE_URL is missing. See README or run npm run demo.');
    // Vercel's editor and .env files often hold a PEM on one line with literal \n.
    const configured = env.DATABASE_CA_CERT?.replaceAll('\\n', '\n').trim();
    if (configured && !configured.includes('-----BEGIN CERTIFICATE-----'))
        throw new Error(`DATABASE_CA_CERT must hold the PEM text of the CA certificate (it starts with -----BEGIN CERTIFICATE-----), not a file name; it holds ${configured.length} characters. For Supabase it can be removed: the Supabase CA is built in.`);
    const ca = configured || (isSupabaseHost(url) ? SUPABASE_ROOT_CA_2021 : undefined);
    if (ca)
        return { connectionString: withoutTlsParams(url), ssl: { ca, rejectUnauthorized: true } };
    if (env.VERCEL === '1' && !requestsTls(url))
        throw new Error('The database connection on Vercel must be encrypted. Add sslmode=verify-full to DATABASE_URL, or set DATABASE_CA_CERT when the provider signs with its own CA.');
    return { connectionString: url };
}
// Host part of postgresql://user:password@host:port/db, matched on whole domain labels.
function isSupabaseHost(url: string) {
    const host = url.slice(url.lastIndexOf('@') + 1).split(/[:/?]/)[0].toLowerCase();
    return host.endsWith('.supabase.com') || host.endsWith('.supabase.co');
}
const query = (url: string) => new URLSearchParams(url.includes('?') ? url.slice(url.indexOf('?') + 1) : '');
function requestsTls(url: string) {
    const params = query(url);
    const mode = params.get('sslmode');
    if (mode)
        return mode !== 'disable';
    return ['true', '1'].includes(params.get('ssl') ?? '');
}
function withoutTlsParams(url: string) {
    if (!url.includes('?'))
        return url;
    const params = query(url);
    for (const name of URL_TLS_PARAMS)
        params.delete(name);
    const base = url.slice(0, url.indexOf('?'));
    return params.size ? `${base}?${params}` : base;
}
