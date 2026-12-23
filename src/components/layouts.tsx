import Link from 'next/link';
import { ArrowUpRight, Mail, Settings2, SquarePen, HeartHandshake } from 'lucide-react';
import type { ReactNode } from 'react';
import { Brand, Badge } from './ui';
export function DemoBanner() { return process.env.VERCEL !== '1' && <div className="demo-banner"><span className="demo-dot"/>โหมดทดลอง · โรงเรียน บุคคล และประกาศงานเป็นข้อมูลสมมติ</div>; }
export function Footer() { return <footer className="site-footer"><div className="container footer-grid"><div><Brand /><p className="muted">ทุกการสอนมีคุณค่า<br />ทุกเส้นทางเริ่มต้นด้วยโอกาสที่ใช่</p></div><div><h4>สำหรับคุณครู</h4><Link href="/jobs">ค้นหางานครู</Link><Link href="/schools">รู้จักโรงเรียน</Link><Link href="/register">สร้างโปรไฟล์</Link></div><div><h4>สำหรับโรงเรียน</h4><Link href="/for-schools">ค้นหาครูที่เหมาะสม</Link><Link href="/register?role=SCHOOL">ลงทะเบียนโรงเรียน</Link><Link href="/login">จัดการประกาศงาน</Link></div><div><h4>TeachMatch</h4><Link href="/about">เกี่ยวกับเรา</Link><Link href="/privacy">นโยบายความเป็นส่วนตัว</Link><Link href="/terms">เงื่อนไขการใช้งาน</Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} TeachMatch · Functional prototype</span><span>ออกแบบเพื่อครูและโรงเรียนในประเทศไทย <HeartHandshake size={15}/></span></div></footer>; }
export function PublicLayout({ children }: {
    children: ReactNode;
}) { return <><main id="main-content" tabIndex={-1}>{children}</main><Footer /></>; }
export function PortalLayout({ children }: {
    children: ReactNode;
}) { return <><main id="main-content" tabIndex={-1} className="container portal-content">{children}</main><footer className="portal-footer"><div className="container"><span>TeachMatch · โอกาสใหม่ของการศึกษา <Badge tone="cream">ทดลองใช้งาน</Badge></span><Link href="/privacy">ความเป็นส่วนตัว <ArrowUpRight size={13}/></Link></div></footer></>; }
/** For a school created at sign-up: its profile needs a district and description before it can be verified. */
export function ProfileFirstNotice() { return <div className="notice"><Settings2 size={22}/><div><h3>เติมโปรไฟล์โรงเรียนให้ครบ</h3><p>เพิ่มอำเภอและข้อมูลแนะนำโรงเรียน แล้วส่งเอกสารให้ทีมงานตรวจสอบก่อนเผยแพร่ประกาศงาน</p><Link href="/school/profile" className="text-link">เติมโปรไฟล์โรงเรียน <SquarePen size={15}/></Link></div></div>; }
export function SetupNotice() { return <div className="notice"><Settings2 size={22}/><div><h3>เริ่มต้นด้วยข้อมูลโรงเรียน</h3><p>สร้างโปรไฟล์และส่งตรวจสอบ เพื่อให้คุณครูมั่นใจในทุกโอกาส</p><Link href="/school/profile" className="text-link">สร้างโปรไฟล์โรงเรียน <SquarePen size={15}/></Link></div></div>; }
export function ContactNote() { return <div className="notice"><Mail size={22}/><div><h3>ต้องการความช่วยเหลือ?</h3><p>ระบบนี้เป็นต้นแบบสำหรับพัฒนาและทดสอบ ยังไม่มีฝ่ายบริการหรือการส่งอีเมลจริง</p></div></div>; }
