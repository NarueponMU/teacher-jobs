import type { Metadata } from 'next';
import { OfflineNotice } from '@/components/offline-notice';
import './globals.css';
export const metadata: Metadata = { title: { default: 'TeachMatch — โอกาสที่ใช่ สำหรับคุณครู', template: '%s | TeachMatch' }, description: 'ค้นหางานครูที่ตรงกับความเชี่ยวชาญและพื้นที่ที่คุณต้องการ เชื่อมครูและโรงเรียนทั่วประเทศไทย', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default function RootLayout({ children }: {
    children: React.ReactNode;
}) {
    return <html lang="th" data-scroll-behavior="smooth"><body>
        {/* A page that loads behind loading.tsx arrives hidden, and a script shows it. Without scripts, show it from here.
            Tailwind hides [hidden] in its base layer, and only a rule in that layer can win over it. */}
        <noscript><style>{'@layer base { body [hidden][id^="S:"] { display: block !important; } } .loading-state { display: none; }'}</style></noscript>
        <a className="skip-link" href="#main-content">ข้ามไปเนื้อหา</a>{children}<OfflineNotice/>
    </body></html>;
}
