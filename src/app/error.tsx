'use client';
import Link from 'next/link';
import { useTransition } from 'react';

/** Shown to teachers and schools when a page fails, so it says what they can do. The cause is in the server log. */
export default function ErrorPage({ retry }: {
    error: unknown;
    retry: () => void;
}) {
    const [trying, startTrying] = useTransition();
    return <main className="system-state" id="main-content">
        <h1>เปิดหน้านี้ไม่สำเร็จ</h1>
        <p>ระบบขัดข้องชั่วคราว กรุณารอสักครู่แล้วกดลองอีกครั้ง<br />หากยังเปิดไม่ได้ กรุณากลับมาใหม่ภายหลัง</p>
        {/* retry asks the server for the page again; reset would only draw the same failure. */}
        <button className="btn" aria-busy={trying} onClick={() => startTrying(retry)}>{trying ? 'กำลังลองอีกครั้ง…' : 'ลองอีกครั้ง'}</button>
        <Link className="text-link" href="/">กลับหน้าหลัก</Link>
    </main>;
}
