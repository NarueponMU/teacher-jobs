import Link from 'next/link';
export default function NotFound() { return <main className="system-state" id="main-content"><span className="eyebrow">404 · TEACHMATCH</span><h1>ไม่พบหน้าที่คุณกำลังมองหา</h1><p>ลิงก์อาจเปลี่ยนไป หรือคุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้</p><Link href="/jobs" className="btn">ค้นหาโอกาสใหม่</Link></main>; }
