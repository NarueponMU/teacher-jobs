'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Menu, X, ArrowUpRight, ChevronDown } from 'lucide-react';
import { Brand } from './ui';

const publicLinks = [
    { href: '/jobs', label: 'ค้นหางาน' },
    { href: '/schools', label: 'ค้นหาโรงเรียน' },
    { href: '/about', label: 'รู้จัก TeachMatch' },
];

function useDisclosure() {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    function onKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape' && open) {
            setOpen(false);
            trigger.current?.focus();
        }
    }
    return { open, setOpen, trigger, onKeyDown };
}

export function PublicNav({ role }: { role?: string }) {
    const { open, setOpen, trigger, onKeyDown } = useDisclosure();
    const pathname = usePathname();
    const portal = role === 'TEACHER' ? '/teacher' : role === 'SCHOOL' ? '/school' : '/admin';
    const renderLinks = (links: typeof publicLinks) => links.map(({ href, label }) => {
        const current = pathname === href || pathname.startsWith(href + '/');
        return <Link key={href} href={href} className={current ? 'active' : undefined}
            aria-current={pathname === href ? 'page' : current ? 'location' : undefined}
            onClick={() => setOpen(false)}>{label}</Link>;
    });
    return <header className="site-header" onKeyDown={onKeyDown}>
        <div className="container nav-inner">
            <Brand />
            <nav className="desktop-nav" aria-label="เมนูหลัก">{renderLinks(publicLinks)}</nav>
            <div className="nav-actions">
                <Link className="nav-login" href={role ? portal : '/login'}>{role ? 'พื้นที่ของฉัน' : 'เข้าสู่ระบบ'}</Link>
                {!role && <Link href="/for-schools" className="btn btn-secondary small">สำหรับโรงเรียน<ArrowUpRight size={16}/></Link>}
                <button ref={trigger} type="button" className="icon-button mobile-toggle" aria-label={open ? 'ปิดเมนู' : 'เปิดเมนู'}
                    aria-expanded={open} aria-controls="public-mobile-menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
            </div>
        </div>
        <nav className="mobile-menu" id="public-mobile-menu" hidden={!open} aria-label="เมนูหลัก">
            {renderLinks([...publicLinks, { href: '/for-schools', label: 'สำหรับโรงเรียน' }, ...(!role ? [{ href: '/register', label: 'สร้างบัญชี' }] : [])])}
        </nav>
    </header>;
}

type PortalLink = { href: string; label: string; icon: ReactNode };

function currentPortalLink(links: PortalLink[], pathname: string) {
    return links.find(link => pathname === link.href || (link.href.split('/').length > 2 && pathname.startsWith(link.href + '/')));
}

export function PortalLinks({ links, onNavigate }: { links: PortalLink[]; onNavigate?: () => void }) {
    const pathname = usePathname();
    const current = currentPortalLink(links, pathname);
    return <nav className="portal-links" aria-label="เมนูพื้นที่ส่วนตัว">
        {links.map(link => <Link key={link.href} href={link.href} className={link === current ? 'active' : undefined}
            aria-current={link === current ? (pathname === link.href ? 'page' : 'location') : undefined}
            onClick={onNavigate}>{link.icon}<span>{link.label}</span></Link>)}
    </nav>;
}

export function PortalMobileNav({ links, children }: { links: PortalLink[]; children: ReactNode }) {
    const pathname = usePathname();
    const current = currentPortalLink(links, pathname);
    const { open, setOpen, trigger, onKeyDown } = useDisclosure();
    return <div className="portal-mobile-nav" onKeyDown={onKeyDown}>
        <button ref={trigger} type="button" className="portal-menu-toggle" aria-expanded={open} aria-controls="portal-menu"
            onClick={() => setOpen(!open)}>
            <span>{current?.icon}{current?.label ?? 'พื้นที่ทำงาน'}</span><span>เมนู <ChevronDown size={17}/></span>
        </button>
        <div id="portal-menu" hidden={!open} className="portal-menu">
            <PortalLinks links={links} onNavigate={() => setOpen(false)}/>
            <div className="portal-menu-actions">{children}</div>
        </div>
    </div>;
}
