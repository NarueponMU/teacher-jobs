import Link from 'next/link';
import { ArrowUpRight, Mail, LayoutDashboard, UserRound, BriefcaseBusiness, Bookmark, FileText, CalendarDays, Bell, School, UsersRound, ShieldCheck, Settings2, ScrollText, Search, LogOut, SquarePen, HeartHandshake } from 'lucide-react';
import type { ReactNode } from 'react';
import type { User } from '@/lib/types';
import { PublicNav, PortalLinks, PortalMobileNav } from './navigation';
import { Brand, Badge } from './ui';
import { ActionButton } from './actions';
import { getNotifications } from '@/repositories';
export function DemoBanner() { return process.env.VERCEL !== '1' && <div className="demo-banner"><span className="demo-dot"/>โหมดทดลอง · โรงเรียน บุคคล และประกาศงานเป็นข้อมูลสมมติ</div>; }
export function Footer() { return <footer className="site-footer"><div className="container footer-grid"><div><Brand /><p className="muted">ทุกการสอนมีคุณค่า<br />ทุกเส้นทางเริ่มต้นด้วยโอกาสที่ใช่</p></div><div><h4>สำหรับคุณครู</h4><Link href="/jobs">ค้นหางานครู</Link><Link href="/schools">รู้จักโรงเรียน</Link><Link href="/register">สร้างโปรไฟล์</Link></div><div><h4>สำหรับโรงเรียน</h4><Link href="/for-schools">ค้นหาครูที่เหมาะสม</Link><Link href="/register?role=SCHOOL">ลงทะเบียนโรงเรียน</Link><Link href="/login">จัดการประกาศงาน</Link></div><div><h4>TeachMatch</h4><Link href="/about">เกี่ยวกับเรา</Link><Link href="/privacy">นโยบายความเป็นส่วนตัว</Link><Link href="/terms">เงื่อนไขการใช้งาน</Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} TeachMatch · Functional prototype</span><span>ออกแบบเพื่อครูและโรงเรียนในประเทศไทย <HeartHandshake size={15}/></span></div></footer>; }
export function PublicLayout({ user, children }: {
    user: User | null;
    children: ReactNode;
}) { return <><DemoBanner /><PublicNav role={user?.role}/><main id="main-content" tabIndex={-1}>{children}</main><Footer /></>; }
export async function PortalLayout({ user, children }: {
    user: User;
    children: ReactNode;
}) {
    const teacher = user.role === 'TEACHER';
    const admin = user.role === 'ADMIN';
    const base = teacher ? '/teacher' : admin ? '/admin' : '/school';
    const notifications = await getNotifications(user.id);
    const unread = notifications.filter(n => !n.is_read).length;
    const links = teacher ? [
        { href: base, label: 'ภาพรวม', icon: <LayoutDashboard size={19}/> }, { href: base + '/profile', label: 'โปรไฟล์ของฉัน', icon: <UserRound size={19}/> }, { href: '/jobs', label: 'ค้นหางาน', icon: <Search size={19}/> }, { href: base + '/recommended', label: 'งานที่เหมาะกับฉัน', icon: <BriefcaseBusiness size={19}/> }, { href: base + '/saved', label: 'งานที่บันทึก', icon: <Bookmark size={19}/> }, { href: base + '/applications', label: 'ใบสมัครของฉัน', icon: <FileText size={19}/> }, { href: base + '/interviews', label: 'นัดสัมภาษณ์', icon: <CalendarDays size={19}/> }, { href: base + '/notifications', label: 'การแจ้งเตือน', icon: <Bell size={19}/> }
    ] : admin ? [
        { href: base, label: 'ภาพรวมระบบ', icon: <LayoutDashboard size={19}/> }, { href: base + '/schools', label: 'ตรวจสอบโรงเรียน', icon: <ShieldCheck size={19}/> }, { href: base + '/users', label: 'บัญชีผู้ใช้งาน', icon: <UsersRound size={19}/> }, { href: base + '/jobs', label: 'ตรวจสอบประกาศ', icon: <BriefcaseBusiness size={19}/> }, { href: base + '/audit', label: 'ประวัติการทำรายการ', icon: <ScrollText size={19}/> }, { href: base + '/notifications', label: 'การแจ้งเตือน', icon: <Bell size={19}/> }
    ] : [
        { href: base, label: 'ภาพรวมการรับสมัคร', icon: <LayoutDashboard size={19}/> }, { href: base + '/profile', label: 'ข้อมูลโรงเรียน', icon: <School size={19}/> }, { href: base + '/verification', label: 'ยืนยันโรงเรียน', icon: <ShieldCheck size={19}/> }, { href: base + '/jobs', label: 'ประกาศงาน', icon: <BriefcaseBusiness size={19}/> }, { href: base + '/applicants', label: 'จัดการผู้สมัคร', icon: <UsersRound size={19}/> }, { href: base + '/candidates', label: 'ค้นหาคุณครู', icon: <Search size={19}/> }, { href: base + '/interviews', label: 'นัดสัมภาษณ์', icon: <CalendarDays size={19}/> }, { href: base + '/notifications', label: 'การแจ้งเตือน', icon: <Bell size={19}/> }
    ];
    return <><DemoBanner /><div className="portal-shell"><aside className="portal-sidebar"><Brand /><p className="portal-role">{teacher ? 'พื้นที่คุณครู' : admin ? 'ผู้ดูแลระบบ' : 'พื้นที่โรงเรียน'}</p><PortalLinks links={links}/><div className="sidebar-bottom"><Link href="/jobs"><ArrowUpRight size={17}/>สำรวจตำแหน่งงาน</Link><ActionButton endpoint="auth/logout" data={{}} variant="ghost"><LogOut size={17}/>ออกจากระบบ</ActionButton></div></aside><div className="portal-body"><header className="portal-topbar"><Link href={base} className="portal-mobile-brand">TeachMatch</Link><div className="portal-breadcrumb">พื้นที่{teacher ? 'คุณครู' : admin ? 'ผู้ดูแลระบบ' : 'โรงเรียน'}<span>/</span><Badge tone="cream">ทดลองใช้งาน</Badge></div><div className="portal-user"><Link href={base + '/notifications'} className="notification-button" aria-label={`การแจ้งเตือน ${unread} รายการที่ยังไม่อ่าน`}><Bell size={20}/>{unread > 0 && <i />}</Link><span className="avatar">{user.name.slice(0, 1)}</span><span className="user-info"><b>{user.name}</b><small>{teacher ? 'บัญชีคุณครู' : admin ? 'ผู้ดูแลระบบ' : 'บัญชีโรงเรียน'}</small></span></div></header><PortalMobileNav links={links}><ActionButton endpoint="auth/logout" data={{}} variant="ghost"><LogOut size={17}/>ออกจากระบบ</ActionButton></PortalMobileNav><main id="main-content" tabIndex={-1} className="portal-content">{children}</main><footer className="portal-footer"><span>TeachMatch · โอกาสใหม่ของการศึกษา</span><Link href="/privacy">ความเป็นส่วนตัว <ArrowUpRight size={13}/></Link></footer></div></div></>;
}
/** For a school created at sign-up: its profile needs a district and description before it can be verified. */
export function ProfileFirstNotice() { return <div className="notice"><Settings2 size={22}/><div><h3>เติมโปรไฟล์โรงเรียนให้ครบ</h3><p>เพิ่มอำเภอและข้อมูลแนะนำโรงเรียน แล้วส่งเอกสารให้ทีมงานตรวจสอบก่อนเผยแพร่ประกาศงาน</p><Link href="/school/profile" className="text-link">เติมโปรไฟล์โรงเรียน <SquarePen size={15}/></Link></div></div>; }
export function SetupNotice() { return <div className="notice"><Settings2 size={22}/><div><h3>เริ่มต้นด้วยข้อมูลโรงเรียน</h3><p>สร้างโปรไฟล์และส่งตรวจสอบ เพื่อให้คุณครูมั่นใจในทุกโอกาส</p><Link href="/school/profile" className="text-link">สร้างโปรไฟล์โรงเรียน <SquarePen size={15}/></Link></div></div>; }
export function ContactNote() { return <div className="notice"><Mail size={22}/><div><h3>ต้องการความช่วยเหลือ?</h3><p>ระบบนี้เป็นต้นแบบสำหรับพัฒนาและทดสอบ ยังไม่มีฝ่ายบริการหรือการส่งอีเมลจริง</p></div></div>; }
