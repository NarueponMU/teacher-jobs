'use client';
import { WifiOff } from 'lucide-react';
import { useOffline } from 'next/offline';

/** While the connection is down Next.js holds searches and page changes and sends them once it is back (`experimental.useOffline`). */
export function OfflineNotice() {
    const offline = useOffline();
    // The status region is always there, so a screen reader hears the message when it appears.
    return <div className="offline-notice" role="status">
        {offline && <p><WifiOff size={18} aria-hidden="true"/><span>ไม่ได้เชื่อมต่ออินเทอร์เน็ต <span className="nowrap">จะทำต่อให้เอง</span><span className="nowrap">เมื่อกลับมาเชื่อมต่อ</span></span></p>}
    </div>;
}
