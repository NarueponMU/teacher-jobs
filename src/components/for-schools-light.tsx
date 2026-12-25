'use client';
import { useEffect } from 'react';

/** Starts the lights of the opening scene once the school's two pictures can be drawn, or after six seconds without
 *  them. It is also sent as text, so it may use nothing from outside itself. */
function light() {
    const stage = document.querySelector<HTMLElement>('.fs-stage');
    if (!stage || 'lit' in stage.dataset) return;
    const start = () => { stage.dataset.lit = ''; };
    setTimeout(start, 6000);
    Promise.all(['.fs-dusk img', '.fs-yard img'].map(name => stage.querySelector<HTMLImageElement>('.fs-open ' + name)?.decode())).then(start, start);
}

/** The signals behind the opening scene; everything that moves is CSS. The lights are started by the page's own HTML, so
 *  they neither wait for the site's scripts nor need them. Coming from another page that HTML is not read, and the effect
 *  does it (node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md). */
export function LightsOn() {
    useEffect(() => {
        light();
        const scene = document.querySelector<HTMLElement>('.fs-open');
        if (!scene || !matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
        // The scene leans a little towards the mouse.
        const lean = ({ clientX, clientY }: PointerEvent) => {
            scene.style.setProperty('--lean-x', (clientX / innerWidth * 2 - 1).toFixed(3));
            scene.style.setProperty('--lean-y', (clientY / innerHeight * 2 - 1).toFixed(3));
        };
        scene.addEventListener('pointermove', lean);
        return () => scene.removeEventListener('pointermove', lean);
    }, []);
    return <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `(${light})()` }}/>;
}
