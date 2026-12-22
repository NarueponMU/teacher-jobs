'use client';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** Marks its box `data-reveal="wait"` until it scrolls into view, then `"play"`, once. A box already on screen,
 *  reduced motion, or no JavaScript leaves it unmarked, and unmarked is the finished state. */
export function Reveal({ className, children }: { className?: string; children: ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = box.current;
        if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || el.getBoundingClientRect().top < innerHeight * .9)
            return;
        el.dataset.reveal = 'wait';
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting)
                return;
            el.dataset.reveal = 'play';
            observer.disconnect();
        }, { threshold: .4 });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return <div ref={box} className={className}>{children}</div>;
}
