import type { Role } from './types.ts';

export type MenuIcon = 'overview' | 'search' | 'school' | 'saved' | 'document' | 'jobs' | 'people' | 'calendar' | 'verify' | 'history' | 'profile' | 'external';

export interface MenuItem {
    href: string;
    label: string;
    /** Label for the phone dock, where five entries share the width. */
    short?: string;
    icon: MenuIcon;
    /** Other addresses that belong to this entry, such as the second tab of a merged page. */
    within?: string[];
}

export interface SiteMenu {
    /** The person's own first page. */
    home: string;
    /** Who the account belongs to, in words. */
    label: string;
    main: MenuItem[];
    account: MenuItem[];
}

const publicJobs: MenuItem = { href: '/jobs', label: 'ดูประกาศงานบนเว็บ', icon: 'external' };

const visitor: SiteMenu = {
    home: '/', label: '',
    main: [
        { href: '/jobs', label: 'ค้นหางาน', icon: 'search' },
        { href: '/schools', label: 'ค้นหาโรงเรียน', icon: 'school' },
        { href: '/for-schools', label: 'สำหรับโรงเรียน', icon: 'jobs' },
    ],
    account: [],
};

const menus: Record<Role, SiteMenu> = {
    TEACHER: {
        home: '/teacher', label: 'บัญชีคุณครู',
        main: [
            { href: '/teacher', label: 'ภาพรวม', icon: 'overview' },
            { href: '/jobs', label: 'ค้นหางาน', icon: 'search' },
            { href: '/schools', label: 'ค้นหาโรงเรียน', short: 'โรงเรียน', icon: 'school' },
            { href: '/teacher/saved', label: 'งานที่บันทึก', icon: 'saved' },
            { href: '/teacher/applications', label: 'ใบสมัคร', icon: 'document', within: ['/teacher/interviews'] },
        ],
        account: [{ href: '/teacher/profile', label: 'โปรไฟล์ของฉัน', icon: 'profile' }],
    },
    SCHOOL: {
        home: '/school', label: 'บัญชีโรงเรียน',
        main: [
            { href: '/school', label: 'ภาพรวม', icon: 'overview' },
            { href: '/school/jobs', label: 'ประกาศงาน', icon: 'jobs' },
            { href: '/school/applicants', label: 'ผู้สมัคร', icon: 'people' },
            { href: '/school/interviews', label: 'นัดสัมภาษณ์', icon: 'calendar' },
            { href: '/school/candidates', label: 'ค้นหาครู', icon: 'search' },
        ],
        account: [
            { href: '/school/profile', label: 'ข้อมูลและการยืนยันโรงเรียน', icon: 'verify', within: ['/school/verification'] },
            publicJobs,
        ],
    },
    ADMIN: {
        home: '/admin', label: 'ผู้ดูแลระบบ',
        main: [
            { href: '/admin', label: 'ภาพรวม', icon: 'overview' },
            { href: '/admin/schools', label: 'โรงเรียน', icon: 'verify' },
            { href: '/admin/users', label: 'ผู้ใช้งาน', icon: 'people' },
            { href: '/admin/jobs', label: 'ประกาศงาน', icon: 'jobs' },
            { href: '/admin/audit', label: 'ประวัติ', icon: 'history' },
        ],
        account: [publicJobs],
    },
};

export const menuFor = (role?: Role): SiteMenu => role ? menus[role] : visitor;

/** The entry a page belongs to. An overview (`/teacher`) stands for itself only, never for the pages below it. */
export function currentItem(items: MenuItem[], pathname: string) {
    return items.find(({ href, within = [] }) => [href, ...within].some(path => pathname === path
        || (!isOverview(path) && pathname.startsWith(path + '/'))));
}

const isOverview = (path: string) => Object.values(menus).some(menu => menu.home === path);
