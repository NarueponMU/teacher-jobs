import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CircleAlert, Mail, Settings2, ShieldCheck, HeartHandshake } from 'lucide-react';
import type { ReactNode } from 'react';
import { footerFor, menuFor } from '@/lib/navigation';
import { currentUser } from '@/lib/session';
import type { Membership, School } from '@/lib/types';
import { schoolDetailsMissing } from '@/services/rules';
import { Brand, Badge } from './ui';
export function DemoBanner() { return process.env.VERCEL !== '1' && <div className="demo-banner"><span className="demo-dot"/>โหมดทดลอง · โรงเรียน บุคคล และประกาศงานเป็นข้อมูลสมมติ</div>; }
/** Offers a visitor an account, and whoever has one their own pages. */
export async function Footer() {
    const role = (await currentUser())?.role;
    return <footer className="site-footer">
        <div className="container footer-grid">
            <div><Brand href={menuFor(role).logo}/><p className="muted">ทุกการสอนมีคุณค่า<br />ทุกเส้นทางเริ่มต้นด้วยโอกาสที่ใช่</p></div>
            {footerFor(role).map(({ title, links }) => <div key={title}><h4>{title}</h4>{links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}</div>)}
            <div><h4>TeachMatch</h4><Link href="/about">เกี่ยวกับเรา</Link><Link href="/privacy">นโยบายความเป็นส่วนตัว</Link><Link href="/terms">เงื่อนไขการใช้งาน</Link></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} TeachMatch · Functional prototype</span><span>ออกแบบเพื่อครูและโรงเรียนในประเทศไทย <HeartHandshake size={15}/></span></div>
    </footer>;
}
export function PublicLayout({ children }: {
    children: ReactNode;
}) { return <><main id="main-content" tabIndex={-1}>{children}</main><Footer /></>; }
export function PortalLayout({ children }: {
    children: ReactNode;
}) { return <><main id="main-content" tabIndex={-1} className="container portal-content">{children}</main><footer className="portal-footer"><div className="container"><span>TeachMatch · โอกาสใหม่ของการศึกษา <Badge tone="cream">ทดลองใช้งาน</Badge></span><Link href="/privacy">ความเป็นส่วนตัว <ArrowUpRight size={13}/></Link></div></footer></>; }
/** What stands between a school and being verified, with the way there. Nothing once it is up to somebody else, or done. */
export function VerificationStep({ school, member, reason }: { school: School; member: Membership; reason: string }) {
    if (school.verification === 'VERIFIED')
        return null;
    const missing = schoolDetailsMissing(school);
    const [text, label, href] = member.role === 'RECRUITER' ? ['เจ้าของหรือผู้ดูแลโรงเรียนเป็นผู้ส่งเอกสารยืนยัน', 'ดูสถานะ', '/school/verification']
        : missing.length ? [`เริ่มจากเติม${missing.join('และ')} แล้วส่งเอกสารให้ทีมงานตรวจสอบ`, 'เติมข้อมูลโรงเรียน', '/school/profile']
        : school.verification === 'PENDING' ? ['ทีมงานกำลังตรวจสอบเอกสาร ผลจะขึ้นที่กระดิ่งแจ้งเตือน', 'ดูสถานะ', '/school/verification']
        : ['ข้อมูลโรงเรียนครบแล้ว เหลือส่งเอกสารให้ทีมงานตรวจสอบ', 'ส่งเอกสารยืนยัน', '/school/verification'];
    return <div className="notice"><ShieldCheck size={22}/><div><h3>{reason}</h3><p>{text}</p><Link href={href} className="text-link">{label}<ArrowRight size={15}/></Link></div></div>;
}
export function SetupNotice() { return <div className="notice"><Settings2 size={22}/><div><h3>เริ่มต้นด้วยข้อมูลโรงเรียน</h3><p>บอกข้อมูลและส่งตรวจสอบ เพื่อให้คุณครูมั่นใจในทุกโอกาส</p><Link href="/school/profile" className="text-link">เติมข้อมูลโรงเรียน<ArrowRight size={15}/></Link></div></div>; }
export const SuspendedNotice = ({ reason }: { reason: string }) => <div className="notice error"><CircleAlert size={22} aria-hidden="true"/><div><h3>โรงเรียนถูกระงับการใช้งาน</h3>
    <p>ประกาศงานไม่แสดงต่อคุณครู และจัดการผู้สมัครไม่ได้จนกว่าทีมงานจะคืนสิทธิ์</p>{reason && <div className="hold-note"><b>เหตุผลที่ระงับ</b> {reason}</div>}</div></div>;
export function ContactNote() { return <div className="notice"><Mail size={22}/><div><h3>ต้องการความช่วยเหลือ?</h3><p>ระบบนี้เป็นต้นแบบสำหรับพัฒนาและทดสอบ ยังไม่มีฝ่ายบริการหรือการส่งอีเมลจริง</p></div></div>; }
