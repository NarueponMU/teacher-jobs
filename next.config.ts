import type { NextConfig } from 'next';
const config: NextConfig = {
    serverExternalPackages: ['pg'],
    poweredByHeader: false,
    // "งานที่เหมาะกับฉัน" is the best-match order of the job search; its old address still opens.
    async redirects() {
        return [{ source: '/teacher/recommended', destination: '/jobs?sort=recommended', permanent: false }];
    },
    async headers() {
        return [{ source: '/(.*)', headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
                ] }];
    }
};
export default config;
