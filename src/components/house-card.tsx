'use client';
import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLiveSearch } from './live-search';

/**
 * A school's card around its rooms. With `more`, only the first three rooms show until the card is opened. Beside other
 * cards it then grows over the row below, so nothing on the page moves, and folds as soon as something else is used;
 * alone in its row it gets longer and stays so until it is folded. Without JavaScript every room shows.
 */
export function HouseCard({ kind, roof, rooms, more, foot, children }: {
    kind: string;
    roof: ReactNode;
    /** Who the school is. */
    children: ReactNode;
    /** List items. */
    rooms?: ReactNode;
    /** What the row for the rooms left out says. */
    more?: ReactNode;
    foot: ReactNode;
}) {
    const { updates } = useLiveSearch();
    const card = useRef<HTMLElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    /** The search the card was opened in, for a new one folds it, and the height it keeps in its row. */
    const [opened, setOpened] = useState<{ search: number; height?: number }>();
    const open = opened?.search === updates;
    const height = open ? opened.height : undefined;
    const over = height !== undefined;

    useEffect(() => {
        if (!over)
            return;
        const width = window.innerWidth;
        const fold = () => setOpened(undefined);
        const press = (event: PointerEvent) => { if (!card.current?.contains(event.target as Node)) fold(); };
        // On a phone the address bar comes and goes, which changes only the height.
        const resize = () => { if (window.innerWidth !== width) fold(); };
        function key(event: KeyboardEvent) {
            if (event.key !== 'Escape')
                return;
            if (card.current?.contains(document.activeElement))
                button.current?.focus({ preventScroll: true });
            fold();
        }
        document.addEventListener('pointerdown', press);
        document.addEventListener('keydown', key);
        window.addEventListener('resize', resize);
        return () => {
            document.removeEventListener('pointerdown', press);
            document.removeEventListener('keydown', key);
            window.removeEventListener('resize', resize);
        };
    }, [over]);

    function toggle() {
        const house = card.current!;
        const alone = getComputedStyle(house.closest('.house-grid')!).gridTemplateColumns.split(' ').length === 1;
        setOpened(open ? undefined : { search: updates, height: alone ? undefined : house.offsetHeight });
    }
    function leave(event: FocusEvent) {
        if (over && event.relatedTarget && !card.current!.contains(event.relatedTarget))
            setOpened(undefined);
    }
    return <article ref={card} className="house" data-kind={kind} data-folded={more && !open ? '' : undefined} data-over={over || undefined} style={{ height }} onBlur={leave}>
        <div className="house-top">{roof}</div>
        <div className="house-wall">
            {children}
            {rooms && <div className="house-rooms">
                <ul aria-label="วิชาที่เปิดรับ">{rooms}</ul>
                {more && <button ref={button} type="button" className="more-rooms" aria-expanded={open} onClick={toggle}>{open ? 'ย่อ' : more}<ChevronDown size={16} aria-hidden="true"/></button>}
            </div>}
            <div className="house-foot">{foot}</div>
        </div>
    </article>;
}
