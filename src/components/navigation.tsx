'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, KeyboardEvent, PointerEvent, RefObject } from 'react';
import { Bell, Bookmark, BriefcaseBusiness, CalendarDays, ChevronDown, ExternalLink, FileText, LayoutDashboard, LogOut, School, ScrollText, Search, ShieldCheck, UserRound, UsersRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { currentItem, menuFor } from '@/lib/navigation';
import type { MenuIcon, MenuItem } from '@/lib/navigation';
import type { Role } from '@/lib/types';
import { ActionButton } from './actions';
import { Brand } from './ui';

const icons: Record<MenuIcon, LucideIcon> = {
    overview: LayoutDashboard, search: Search, school: School, saved: Bookmark, document: FileText, jobs: BriefcaseBusiness,
    people: UsersRound, calendar: CalendarDays, verify: ShieldCheck, history: ScrollText, profile: UserRound, external: ExternalLink,
};
const order = (index: number) => ({ '--i': index }) as CSSProperties;

/** Where the bar is: part of the page at the top, floating once the page moves, away while reading on. */
function useBarState() {
    const [state, setState] = useState<'top' | 'floating' | 'hidden'>('top');
    useEffect(() => {
        let last: number | null = null;
        let frame = 0;
        const read = () => {
            frame = 0;
            // Clamped, so the rubber band at either end of the page does not count as a change of direction.
            const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
            const moved = last === null ? 0 : y - last;
            if (y < 48)
                setState('top');
            else if (last === null || moved < -6)
                setState('floating');
            else if (moved > 6)
                setState(y > 160 ? 'hidden' : 'floating');
            else
                return;
            last = y;
        };
        const onScroll = () => { frame ||= requestAnimationFrame(read); };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); };
    }, []);
    return state;
}

/** Stretches a strip (the chalk stroke or the pointer's highlight) across `target`. CSS animates its two edges;
    `data-to` says which way it travels, so the leading edge can arrive first. */
function stretch(strip: HTMLElement | SVGSVGElement, target: HTMLElement, draw = false) {
    const width = strip.parentElement!.clientWidth;
    const left = target.offsetLeft;
    const right = width - left - target.offsetWidth;
    const place = (l: number, r: number) => {
        strip.style.setProperty('--strip-l', `${l}px`);
        strip.style.setProperty('--strip-r', `${r}px`);
    };
    if ('on' in strip.dataset) {
        strip.dataset.to = left >= parseFloat(strip.style.getPropertyValue('--strip-l')) ? 'next' : 'prev';
    }
    else {
        place(left, draw ? width - left : right);
        // Settle here first, so the strip appears in place instead of arriving from wherever it last was.
        strip.getBoundingClientRect();
        strip.dataset.on = '';
        strip.dataset.to = 'next';
    }
    place(left, right);
}

/** Keeps the chalk stroke on the chosen entry, also when the menu changes size. */
function useStroke(list: RefObject<HTMLElement | null>, chosen?: string) {
    const stroke = useRef<SVGSVGElement>(null);
    const started = useRef(false);
    useLayoutEffect(() => {
        const box = list.current;
        const strip = stroke.current;
        if (!box || !strip)
            return;
        const follow = () => {
            const label = box.querySelector<HTMLElement>('[data-chosen] .menu-label');
            if (label && box.clientWidth)
                stretch(strip, label, started.current);
            else
                delete strip.dataset.on;
        };
        follow();
        started.current = true;
        const observer = new ResizeObserver(follow);
        observer.observe(box);
        return () => observer.disconnect();
    }, [list, chosen]);
    return stroke;
}

function Chalk({ ref }: { ref?: RefObject<SVGSVGElement | null> }) {
    return <svg ref={ref} className="menu-stroke" viewBox="0 0 400 8" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 4.6C22 3 38 5.6 60 4.4S104 2.8 128 4.2s40 1.6 64 .2 44-1.4 66 .4 42 1 64-.6 50-.6 78 .8"/>
    </svg>;
}

interface Entries {
    items: MenuItem[];
    pathname: string;
    chosen?: string;
    onChoose: (href: string) => void;
}

function EntryLink({ item, pathname, chosen, onChoose, dock = false }: Omit<Entries, 'items'> & { item: MenuItem; dock?: boolean }) {
    const Icon = icons[item.icon];
    const label = (dock && item.short) || item.label;
    const current = currentItem([item], pathname);
    return <Link href={item.href} data-chosen={item.href === chosen ? '' : undefined}
        aria-current={pathname === item.href ? 'page' : current ? 'location' : undefined} onNavigate={() => onChoose(item.href)}>
        {dock && <Icon size={21} aria-hidden="true"/>}<span className="menu-label" data-label={label}>{label}</span>
    </Link>;
}

function MainMenu(entries: Entries) {
    const list = useRef<HTMLElement>(null);
    const glow = useRef<HTMLSpanElement>(null);
    const stroke = useStroke(list, entries.chosen);
    const point = (event: PointerEvent<HTMLElement>) => {
        const link = (event.target as HTMLElement).closest('a');
        if (link && glow.current && event.pointerType === 'mouse')
            stretch(glow.current, link);
    };
    return <nav ref={list} className="site-menu" aria-label="เมนูหลัก" onPointerOver={point}
        onPointerLeave={() => { delete glow.current?.dataset.on; }}>
        <ul>{entries.items.map(item => <li key={item.href}><EntryLink {...entries} item={item}/></li>)}</ul>
        <span ref={glow} className="menu-glow"/><Chalk ref={stroke}/>
    </nav>;
}

/** The same entries within thumb's reach. Shown instead of the main menu on phones and tablets. */
function Dock(entries: Entries) {
    const list = useRef<HTMLElement>(null);
    const stroke = useStroke(list, entries.chosen);
    return <nav ref={list} className="dock" aria-label="เมนูหลัก">
        <ul>{entries.items.map(item => <li key={item.href}><EntryLink {...entries} item={item} dock/></li>)}</ul>
        <Chalk ref={stroke}/>
    </nav>;
}

export function SiteHeader({ user, unread }: {
    user: { name: string; role: Role } | null;
    unread: number;
}) {
    const pathname = usePathname();
    const menu = menuFor(user?.role);
    const bar = useBarState();
    const [open, setOpen] = useState<'account' | 'phone' | null>(null);
    const [target, setTarget] = useState<string | null>(null);
    const [seen, setSeen] = useState(pathname);
    if (seen !== pathname) {
        setSeen(pathname);
        setTarget(null);
        setOpen(null);
    }
    // The stroke leaves for the entry on click; aria-current follows when the page is there.
    const chosen = target ?? currentItem(menu.main, pathname)?.href;
    const choose = useCallback((href: string) => { setTarget(href); setOpen(null); }, []);
    const close = useCallback(() => setOpen(null), []);
    const toggle = useRef<HTMLButtonElement>(null);
    const account = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (open !== 'account')
            return;
        const outside = (event: globalThis.PointerEvent) => {
            if (!account.current?.contains(event.target as Node))
                close();
        };
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open, close]);

    // The phone menu covers the page, so the page behind it takes no focus and does not scroll.
    useEffect(() => {
        if (open !== 'phone')
            return;
        const cover = (inert: boolean) => document.querySelectorAll<HTMLElement>('#main-content, .site-footer').forEach(element => { element.inert = inert; });
        const wide = window.matchMedia('(min-width: 851px)');
        cover(true);
        // Opened over loading.tsx, the menu also covers the page that takes its place.
        const arrivals = new MutationObserver(() => cover(true));
        arrivals.observe(document.body, { childList: true });
        document.documentElement.style.overflow = 'hidden';
        wide.addEventListener('change', close);
        return () => {
            arrivals.disconnect();
            cover(false);
            document.documentElement.style.overflow = '';
            wide.removeEventListener('change', close);
        };
    }, [open, close]);

    function onKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape' && open) {
            close();
            toggle.current?.focus();
        }
    }
    function onAccountBlur(event: FocusEvent) {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
            close();
    }
    function togglePhone() {
        const box = toggle.current!.getBoundingClientRect();
        const header = toggle.current!.closest('header')!;
        header.style.setProperty('--from-x', `${box.left + box.width / 2}px`);
        header.style.setProperty('--from-y', `${box.top + box.height / 2}px`);
        setOpen(open ? null : 'phone');
    }
    const entries: Entries = { items: menu.main, pathname, chosen, onChoose: choose };
    const notifications = menu.home + '/notifications';

    return <><header className="site-header" data-bar={bar} data-open={open ?? undefined} onKeyDown={onKeyDown}>
        <div className="container site-bar">
            <Brand href={menu.logo}/>
            <MainMenu {...entries}/>
            {user ? <div className="site-actions">
                <Link href={notifications} className="notification-button" aria-current={pathname === notifications ? 'page' : undefined}
                    aria-label={unread ? `การแจ้งเตือน ${unread} รายการที่ยังไม่อ่าน` : 'การแจ้งเตือน'}><Bell size={20}/>{unread > 0 && <i/>}</Link>
                <div ref={account} onBlur={onAccountBlur}>
                    <button ref={toggle} type="button" className="account-toggle" data-here={currentItem(menu.account, pathname) && ''} aria-label={`บัญชีของ ${user.name}`} aria-expanded={open === 'account'}
                        aria-controls="account-menu" onClick={() => setOpen(open ? null : 'account')}>
                        <span className="avatar">{user.name.slice(0, 1)}</span><ChevronDown size={16} aria-hidden="true"/>
                    </button>
                    <div id="account-menu" className="account-menu">
                        <p><b>{user.name}</b><small>{menu.label}</small></p>
                        <nav aria-label="บัญชีของฉัน"><ul>{menu.account.map(item => {
                            const Icon = icons[item.icon];
                            return <li key={item.href}><Link href={item.href} onNavigate={close}
                                aria-current={currentItem([item], pathname) ? 'page' : undefined}><Icon size={18} aria-hidden="true"/>{item.label}</Link></li>;
                        })}</ul></nav>
                        <ActionButton endpoint="auth/logout" data={{}} variant="ghost"><LogOut size={18} aria-hidden="true"/>ออกจากระบบ</ActionButton>
                    </div>
                </div>
            </div> : <div className="site-actions">
                <Link className="login-link" href="/login">เข้าสู่ระบบ</Link>
                <Link className="btn small register-link" href="/register">สร้างบัญชี</Link>
                <button ref={toggle} type="button" className="phone-toggle" aria-label={open ? 'ปิดเมนู' : 'เปิดเมนู'}
                    aria-expanded={open === 'phone'} aria-controls="phone-menu" onClick={togglePhone}><i/><i/></button>
            </div>}
        </div>
        {!user && <nav id="phone-menu" className="phone-menu" aria-label="เมนูหลัก">
            <ul>{menu.main.map((item, index) => <li key={item.href} style={order(index)}>
                <EntryLink {...entries} item={item}/>{item.href === chosen && <Chalk/>}
            </li>)}</ul>
            <div style={order(menu.main.length)}>
                <Link className="btn btn-gold" href="/register">สร้างบัญชี</Link>
                <Link className="btn" href="/login">เข้าสู่ระบบ</Link>
            </div>
        </nav>}
    </header>{user && <Dock {...entries}/>}</>;
}
