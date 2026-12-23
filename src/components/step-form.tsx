'use client';
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'next/navigation';

/** The step in the address (`?part=story`), so the browser's back button goes one step back and a link can open any step. */
export function useStep<T extends string>(param: string, steps: readonly T[], first: T): [T, (step: T) => void] {
    const asked = useSearchParams().get(param) as T;
    function go(step: T) {
        const url = new URL(window.location.href);
        url.searchParams.set(param, step);
        window.history.pushState(null, '', url);
    }
    return [steps.includes(asked) ? asked : first, go];
}

/** Moves the cursor when a step opens: to its heading, or to the first answer that has to change after `toProblem()`.
 *  `card` goes on the element around the step. */
export function useStepFocus(step: string) {
    const card = useRef<HTMLDivElement>(null);
    const shown = useRef(step);
    const problem = useRef(false);
    const [, look] = useState(0);
    useEffect(() => {
        const opened = shown.current !== step;
        shown.current = step;
        const field = problem.current ? card.current?.querySelector<HTMLElement>('[data-invalid] :is(input, select, textarea)') : null;
        if (field) {
            problem.current = false;
            return field.focus();
        }
        if (!opened)
            return;
        card.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
        // The button that opened this step was at the foot of the one before. Start from the top, picture included: that is
        // where the finished step shows.
        const whole = card.current?.closest('.step-layout');
        if (whole && whole.getBoundingClientRect().top < 0)
            whole.scrollIntoView({ block: 'start' });
    });
    return { card, toProblem: () => { problem.current = true; look(count => count + 1); } };
}

/** For a button below the fields. Leaving a field can show an error or add a line, and the button would slip from under the
 *  pointer before it is let go: so the field keeps the focus until the press is complete, and is left just before it counts. */
export const pressed = {
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onClick: (event: MouseEvent<HTMLElement>) => { const button = event.currentTarget; flushSync(() => button.focus()); },
};

/** What someone filled in and has not sent yet, for as long as this tab is open. Kept in memory only: a phone number must not
 *  stay behind on a shared computer. */
const drafts = new Map<string, unknown>();
export function useDraft<T>(key: string, saved: T) {
    const [found] = useState(() => drafts.has(key));
    const [values, setValues] = useState<T>(() => (drafts.get(key) as T | undefined) ?? saved);
    const changed = JSON.stringify(values) !== JSON.stringify(saved);
    useEffect(() => {
        if (!changed) {
            drafts.delete(key);
            return;
        }
        drafts.set(key, values);
        const ask = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', ask);
        return () => window.removeEventListener('beforeunload', ask);
    }, [key, values, changed]);
    return { values, setValues, changed, found };
}

/** Holds what a picture shows while it is off the screen, so what changes in it is seen: on a phone the picture is above the
 *  fields being filled in. */
export function WhenSeen<T>({ show, children }: { show: T; children: (shown: T) => ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const latest = JSON.stringify(show);
    const [seen, setSeen] = useState(true);
    const [shown, setShown] = useState(latest);
    if (seen && shown !== latest)
        setShown(latest);
    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: .5 });
        observer.observe(box.current!);
        return () => observer.disconnect();
    }, []);
    return <div ref={box} className="step-picture">{children(JSON.parse(shown) as T)}</div>;
}

export interface StepItem<T extends string> {
    id: T;
    name: string;
    /** Part of the name, for where there is less room. */
    short: string;
    icon: ReactNode;
    done: boolean;
    /** How far it is, in words. */
    note: string;
    /** A step that cannot be opened yet. */
    locked?: boolean;
}
/** The board beside a form in steps: a picture of what the answers make, how far it is, and the way to every step. */
export function StepBoard<T extends string>({ label, steps, current, onSelect, picture, children }: {
    label: string;
    steps: StepItem<T>[];
    current: string;
    onSelect: (id: T) => void;
    picture: ReactNode;
    children: ReactNode;
}) {
    return <aside className="step-board">
        {picture}
        <div className="step-summary">{children}</div>
        <nav aria-label={label}><ol>{steps.map(step => <li key={step.id}>
            <button type="button" data-done={step.done || undefined} disabled={step.locked} aria-current={step.id === current ? 'step' : undefined} aria-label={`${step.name} ${step.note}`} onClick={() => step.id !== current && onSelect(step.id)}>
                <span className="step-mark" aria-hidden="true">{step.icon}<svg viewBox="0 0 24 24"><path d="M5.500 12.500 10 17 18.500 7.500" pathLength={1}/></svg></span>
                <span className="step-name">{step.name}</span><span className="step-short">{step.short}</span>
                <small>{step.note}</small>
            </button>
        </li>)}</ol></nav>
    </aside>;
}
