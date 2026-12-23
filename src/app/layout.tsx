import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: { default: 'TeachMatch — โอกาสที่ใช่ สำหรับคุณครู', template: '%s | TeachMatch' }, description: 'ค้นหางานครูที่ตรงกับความเชี่ยวชาญและพื้นที่ที่คุณต้องการ เชื่อมครูและโรงเรียนทั่วประเทศไทย', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default function RootLayout({ children }: {
    children: React.ReactNode;
}) { return <html lang="th" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main-content">ข้ามไปเนื้อหา</a>{children}</body></html>; }
