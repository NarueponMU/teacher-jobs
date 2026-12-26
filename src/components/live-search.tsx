'use client';
import { createContext, use, useCallback, useEffect, useOptimistic, useRef, useState, useTransition } from 'react';
import type { CSSProperties, ChangeEvent, FormEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, LoaderCircle, MapPin, Search, X } from 'lucide-react';
import { clearedFilters } from '@/lib/job-search';
import type { Changes, OpenWay } from '@/lib/job-search';
import { provinceAliases } from '@/messages/th';
import { Combobox } from './combobox';

type Params = Record<string, string>;
type LiveSearch = {
    /** The query string as the user last asked for it, ahead of the server while a search is in flight. */
    params: Params;
    pending: boolean;
    /** How many searches the user has started on this page; 0 means the results are still the first render. */
    updates: number;
    update: (changes: Changes) => void;
};

const DEBOUNCE_MS = 250;
const LiveSearchContext = createContext<LiveSearch | null>(null);

export function useLiveSearch() {
    const value = use(LiveSearchContext);
    if (!value)
        throw new Error('useLiveSearch must be used inside LiveSearchProvider');
    return value;
}

/** Plain left clicks only, so Cmd/Ctrl-click still opens a link in a new tab. */
export function isPlainClick(event: MouseEvent) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * Owns a search page's URL (/jobs, /schools). Every control asks for a change here; the change is applied to the
 * URL with router.replace inside a transition, so the server page renders the new results while
 * the old ones stay on screen, and the URL stays shareable.
 */
export function LiveSearchProvider({ params, children }: { params: Params; children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [pending, startTransition] = useTransition();
    const [optimistic, setOptimistic] = useOptimistic(params);
    const [updates, setUpdates] = useState(0);
    const requested = useRef(params);

    useEffect(() => {
        if (!pending)
            requested.current = params;
    }, [params, pending]);

    const update = useCallback((changes: Changes) => {
        const next: Params = { ...requested.current };
        for (const [key, value] of Object.entries(changes)) {
            if (value)
                next[key] = value;
            else
                delete next[key];
        }
        delete next.page;
        // Whether to keep the jobs that may pay it is a question only while a salary is asked for.
        if (!next.salary)
            delete next.mayPay;
        requested.current = next;
        setUpdates(count => count + 1);
        const query = new URLSearchParams(next).toString();
        startTransition(() => {
            setOptimistic(next);
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        });
    }, [pathname, router, setOptimistic]);

    return <LiveSearchContext value={{ params: optimistic, pending, updates, update }}>{children}</LiveSearchContext>;
}

/** Hidden copies of the other parameters, so a form submitted without JavaScript keeps them. */
export function KeepParams({ params, except }: { params: Params; except: readonly string[] }) {
    return Object.entries(params).filter(([key, value]) => value && key !== 'page' && !except.includes(key))
        .map(([key, value]) => <input key={key} type="hidden" name={key} value={value}/>);
}

/** A results page's address for these search parameters. */
function searchHref(page: string, params: Params) {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
    return query ? `${page}?${query}` : page;
}

/**
 * A change to the search as a link: it works without JavaScript and, with it, applies in place. The link is often gone
 * from the results it leads to, so the focus moves to their heading.
 */
export function SearchLink({ changes, className, label, current, children }: {
    changes: Changes;
    className?: string;
    label?: string;
    /** Whether the page already shows what this leads to. */
    current?: boolean;
    children: ReactNode;
}) {
    const { params, update } = useLiveSearch();
    const pathname = usePathname();
    return <Link href={searchHref(pathname, { ...params, page: '', ...changes })} className={className} aria-label={label} aria-current={current || undefined} onClick={event => {
        if (!isPlainClick(event))
            return;
        event.preventDefault();
        update(changes);
        const heading = event.currentTarget.closest('.search-results')?.querySelector<HTMLElement>('.results-toolbar h2');
        heading?.focus({ preventScroll: true });
        heading?.scrollIntoView({ block: 'nearest' });
    }}>{children}</Link>;
}

/** One line above the results about what they are, with what to do about it. */
export function ResultsNote({ icon, action, children }: { icon: ReactNode; action?: ReactNode; children: ReactNode }) {
    return <div className="results-note">{icon}<p>{children}</p>{action}</div>;
}

type LiveSearchBarProps = {
    /** The page that holds the full results. The form goes there without JavaScript, and Enter does from any other page. */
    action: string;
    /** The form's accessible name, and the noscript submit button's text. */
    label: string;
    queryLabel: string;
    placeholder: string;
    provinces: readonly string[];
    /** The subjects with the most openings, toggled as the search text. */
    popular?: readonly string[];
    /** Other controls for the row under the console, such as filter chips. */
    children?: ReactNode;
};

export function LiveSearchBar({ action, label, queryLabel, placeholder, provinces, popular, children }: LiveSearchBarProps) {
    const { params, pending, update } = useLiveSearch();
    const router = useRouter();
    const pathname = usePathname();
    const urlQuery = params.q ?? '';
    const [text, setText] = useState(urlQuery);
    // The last search text sent, kept as state for render and as a ref for timers and handlers.
    const [sent, setSent] = useState(urlQuery);
    const [seen, setSeen] = useState(urlQuery);
    const sentRef = useRef(urlQuery);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const input = useRef<HTMLInputElement>(null);

    // The URL changed without this box asking (back button, "ล้างคำค้น"): show its text.
    if (urlQuery !== seen) {
        setSeen(urlQuery);
        if (urlQuery !== sent) {
            setSent(urlQuery);
            setText(urlQuery);
        }
    }

    useEffect(() => () => clearTimeout(timer.current), []);
    useEffect(() => {
        function focusSearch(event: globalThis.KeyboardEvent) {
            if ((event.key !== '/' && event.code !== 'Slash') || event.metaKey || event.ctrlKey || event.altKey)
                return;
            if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]'))
                return;
            event.preventDefault();
            input.current?.focus();
        }
        document.addEventListener('keydown', focusSearch);
        return () => document.removeEventListener('keydown', focusSearch);
    }, []);

    function search(value: string) {
        clearTimeout(timer.current);
        const query = value.trim();
        if (query === sentRef.current)
            return;
        sentRef.current = query;
        setSent(query);
        update({ q: query });
    }
    function onChange(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value;
        setText(value);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => search(value), DEBOUNCE_MS);
    }
    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Escape' && text) {
            event.preventDefault();
            setText('');
            search('');
        }
    }
    function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pathname !== action) {
            clearTimeout(timer.current);
            router.push(searchHref(action, { ...params, q: text.trim() }));
            return;
        }
        search(text);
        // On a phone, Enter means "show me": put the keyboard away so the results are visible.
        if (window.matchMedia('(pointer: coarse)').matches)
            input.current?.blur();
    }
    function clear() {
        setText('');
        search('');
        input.current?.focus();
    }
    function choose(query: string) {
        const next = text.trim() === query ? '' : query;
        setText(next);
        search(next);
    }

    return <form className="job-console-form" action={action} role="search" aria-label={label} onSubmit={onSubmit}>
        <KeepParams params={params} except={['q', 'province']}/>
        <div className="job-console" data-pending={pending || undefined}>
            <div className="console-field">
                <input ref={input} id="search-q" name="q" type="search" value={text} onChange={onChange} onKeyDown={onKeyDown}
                    placeholder={placeholder} maxLength={150} autoComplete="off" spellCheck={false}
                    enterKeyHint="search" aria-keyshortcuts="/"/>
                <label htmlFor="search-q">{queryLabel}</label>
                {pending ? <LoaderCircle className="console-icon spin" size={20} aria-hidden="true"/> : <Search className="console-icon" size={20} aria-hidden="true"/>}
                {text ? <button type="button" className="console-clear" onClick={clear} aria-label="ล้างคำค้น"><X size={18} aria-hidden="true"/></button>
                    : <kbd className="console-kbd" aria-hidden="true">/</kbd>}
            </div>
            <div className="console-field">
                <Combobox id="search-province" name="province" noun="จังหวัด" emptyOption="ทุกจังหวัด" placeholder="พิมพ์จังหวัด" flip
                    options={provinces} aliases={provinceAliases} value={params.province ?? ''}
                    onChange={province => update({ province })}/>
                <label htmlFor="search-province">จังหวัด</label>
                <MapPin className="console-icon" size={20} aria-hidden="true"/>
            </div>
        </div>
        <div className="console-meta">
            {popular && popular.length > 0 && <div className="console-popular">
                <span id="popular-label">เปิดรับมากที่สุด</span>
                <ul aria-labelledby="popular-label">
                    {popular.map(query => <li key={query}>
                        <button type="button" aria-pressed={text.trim() === query} onClick={() => choose(query)}>{query}</button>
                    </li>)}
                </ul>
            </div>}
            {children}
        </div>
        {/* With two text fields, a browser submits on Enter only if the form has a submit button. */}
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true">{label}</button>
        <noscript><button type="submit" className="btn console-submit">{label}</button></noscript>
    </form>;
}

/** On a page that only previews a search: how many openings match, and the way to all of them. */
export function SearchHandoff({ found, total }: { found: number; total: number }) {
    const { params } = useLiveSearch();
    const searching = Boolean(params.q || params.province);
    if (!total)
        return <p className="search-handoff" role="status">ยังไม่มีประกาศเปิดรับในตอนนี้</p>;
    return <p className="search-handoff" role="status">
        {searching && !found && <>ไม่พบงานที่ตรง </>}
        <Link href={found ? searchHref('/jobs', params) : '/jobs'}>
            {searching && found ? `ดูงานที่พบ ${found} ตำแหน่ง` : `ดูงานที่เปิดรับ ${total} ตำแหน่ง`}<ArrowRight size={16} aria-hidden="true"/>
        </Link>
    </p>;
}

/** A preview of the results. `data-live` marks contents that answer a search, so they need not wait for the page's opening sequence. */
export function LivePreview({ className, children }: { className: string; children: ReactNode }) {
    const { pending, updates } = useLiveSearch();
    return <div className={className} aria-busy={pending} data-live={updates > 0 || undefined} data-pending={pending || undefined}>{children}</div>;
}

/** The results column. It stays on screen, dimmed and marked busy, while new results load. */
export function ResultsRegion({ labelledBy, className = '', children }: { labelledBy: string; className?: string; children: ReactNode }) {
    const { pending } = useLiveSearch();
    return <section className={`search-results job-results ${className}`.trim()} aria-labelledby={labelledBy} aria-busy={pending}
        data-pending={pending || undefined}>{children}</section>;
}

/** A number that ticks into place when a search changes it, but not on the first render. */
export function LiveCount({ value }: { value: number }) {
    return <Tick key={value} value={value}/>;
}
function Tick({ value }: { value: number }) {
    const { updates } = useLiveSearch();
    const [enter] = useState(updates > 0);
    return <span className="live-count" data-enter={enter || undefined}>{value.toLocaleString('th-TH')}</span>;
}

/** Wraps one result. Results that arrive from a search rise into place; the first render does not animate. */
export function LiveItem({ index, children }: { index: number; children: ReactNode }) {
    const { updates } = useLiveSearch();
    const [enter] = useState(updates > 0);
    return <div className="live-item" data-enter={enter || undefined} style={{ '--i': index } as CSSProperties}>{children}</div>;
}

/** The results column with nothing in it: why, and what does find something. The picture hangs on a piece of the notice board. */
export function EmptyResults({ art, title, children }: { art: ReactNode; title: ReactNode; children: ReactNode }) {
    const { updates } = useLiveSearch();
    const [enter] = useState(updates > 0);
    return <div className="job-empty" data-enter={enter || undefined}>
        <div className="job-empty-art">{art}</div>
        <div className="job-empty-text"><h3>{title}</h3>{children}</div>
    </div>;
}

/** Changes that do find something, each with how much. The last one drops the whole search. */
export function WaysOn({ ways, everything, unit }: { ways: readonly OpenWay[]; everything: OpenWay; unit: string }) {
    return <ul className="ways-on" aria-label="ทางเลือกอื่น">
        {[...ways, everything].map(({ label, changes, count }) => <li key={label}>
            <SearchLink changes={changes}><span>{label}</span><b>{count.toLocaleString('th-TH')} {unit}</b><ArrowRight size={16} aria-hidden="true"/></SearchLink>
        </li>)}
    </ul>;
}

export function NoMatches({ art, query, corrected, noun, unit, ways, total }: {
    art: ReactNode;
    query?: string;
    /** The search text spelled right, when that finds something. */
    corrected?: string;
    /** What was looked for: "งาน". */
    noun: string;
    unit: string;
    ways: readonly OpenWay[];
    /** How many there are without any search. */
    total: number;
}) {
    return <EmptyResults art={art} title={corrected ? <>หมายถึง “<mark>{corrected}</mark>” ใช่ไหม</> : query ? `ไม่พบ${noun}ที่ตรงกับ “${query}”` : `ไม่พบ${noun}ที่ตรงกับตัวกรองทั้งหมดนี้`}>
        <p>{ways.length ? <>ปรับการค้นหาแบบใดแบบหนึ่งนี้ <span className="nowrap">แล้วจะพบ{noun}</span></> : <>ลองใช้คำอื่น <span className="nowrap">หรือดู{noun}ทั้งหมดก่อน</span></>}</p>
        <WaysOn ways={ways} unit={unit} everything={{ label: `ดู${noun}ทั้งหมด`, changes: { ...clearedFilters, q: '' }, count: total }}/>
    </EmptyResults>;
}
