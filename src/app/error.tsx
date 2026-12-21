'use client';
import Link from 'next/link';
export default function ErrorPage({ reset }: {
    error: Error;
    reset: () => void;
}) { return <main className="system-state" id="main-content"><span className="eyebrow">TEACHMATCH</span><h1>ยังไม่สามารถเปิดหน้านี้ได้</h1><p>กรุณาตรวจสอบว่าฐานข้อมูลทำงานและรัน migration แล้ว<br />สำหรับโหมดทดลอง ใช้คำสั่ง <code>npm run demo</code></p><button className="btn" onClick={reset}>ลองอีกครั้ง</button><Link className="text-link" href="/">กลับหน้าหลัก</Link></main>; }
