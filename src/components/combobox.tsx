'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

type ComboboxProps = {
    id: string;
    name: string;
    options: readonly string[];
    /** The chosen option, or '' before one is chosen. */
    value: string;
    onChange: (value: string) => void;
    /** What the list holds, e.g. "จังหวัด": names the toggle and the no-match message. */
    noun: string;
    placeholder?: string;
    /** What choosing nothing means, e.g. "ทุกจังหวัด": shown until something is chosen, and first in the list. */
    emptyOption?: string;
    required?: boolean;
    /** Other names people type for an option, e.g. กทม for กรุงเทพมหานคร. */
    aliases?: Readonly<Record<string, readonly string[]>>;
    /** Where scrolling plays an animation: with no room below, open the list above the field instead of scrolling to it. */
    flip?: boolean;
    /** Ids of the hint and error that belong to the field. */
    describedBy?: string;
    invalid?: boolean;
};

/** Spaces and full stops do not count: "กทม." finds what "กทม" does. */
const fold = (text: string) => text.toLocaleLowerCase('th').replace(/[\s.]+/g, '');

/** Options matching what was typed: names that start with it first, then names that contain it. */
function match(options: readonly string[], query: string, aliases: ComboboxProps['aliases']) {
    const q = fold(query);
    if (!q) return [...options];
    const starts: string[] = [];
    const contains: string[] = [];
    for (const option of options) {
        const names = [option, ...(aliases?.[option] ?? [])].map(fold);
        if (names.some(name => name.startsWith(q))) starts.push(option);
        else if (names.some(name => name.includes(q))) contains.push(option);
    }
    return [...starts, ...contains];
}

/** The option's name with the typed part marked, so the eye finds why it matched. */
function highlight(option: string, query: string): ReactNode {
    const q = query.trim();
    const at = q ? option.toLocaleLowerCase('th').indexOf(q.toLocaleLowerCase('th')) : -1;
    if (at < 0) return option;
    return <>{option.slice(0, at)}<mark>{option.slice(at, at + q.length)}</mark>{option.slice(at + q.length)}</>;
}

/**
 * A field you can type into or open as a list: typing narrows the list, and only an
 * option from it can be kept (WAI-ARIA combobox with list autocomplete).
 */
export function Combobox({ id, name, options, value, onChange, noun, placeholder, emptyOption, required, aliases, flip, describedBy, invalid }: ComboboxProps) {
    const listId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const committedByKey = useRef(false);
    const selectOnMouseUp = useRef(false);
    // null while the field shows the chosen value; the typed text while someone is searching.
    const [text, setText] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);

    const shown = text === null ? [...options] : match(options, text, aliases);
    if (emptyOption && fold(emptyOption).startsWith(fold(text ?? ''))) shown.unshift(emptyOption);
    const chosen = value || emptyOption;
    const activeOption = open ? shown[active] : undefined;

    // Before the effect below, which scrolls only to a list that opens downwards.
    useLayoutEffect(() => {
        const list = listRef.current;
        const field = inputRef.current;
        if (!open || !flip || !list?.parentElement || !field) return;
        const { top, bottom } = field.getBoundingClientRect();
        // The tallest the list gets, so it does not change sides while someone types.
        const room = parseFloat(getComputedStyle(list).maxHeight) + 24;
        list.parentElement.toggleAttribute('data-above', innerHeight - bottom < room && top > room);
    }, [open, flip]);

    useEffect(() => {
        if (!open) return;
        const list = listRef.current;
        if (!list) return;
        // Keep the active row in the list's view by moving the list itself: a second scrollIntoView
        // would cut short the page's smooth scroll below.
        const item = list.querySelector<HTMLElement>(`[data-index="${active}"]`);
        if (item) {
            const top = item.offsetTop - list.offsetTop;
            const bottom = top + item.offsetHeight;
            if (top < list.scrollTop) list.scrollTop = top - 4;
            else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 4;
        }
        // Bring the whole list on screen; on a phone it can open below the fold.
        if (!list.parentElement?.hasAttribute('data-above')) list.parentElement?.scrollIntoView({ block: 'nearest' });
    }, [open, active]);

    function show(start: 'chosen' | 'first' | 'last') {
        const at = shown.findIndex(option => option === chosen);
        setOpen(true);
        setActive(at >= 0 ? at : start === 'last' ? shown.length - 1 : start === 'first' ? 0 : -1);
    }
    function close() {
        setOpen(false);
        setText(null);
        setActive(-1);
    }
    function choose(option: string) {
        const next = option === emptyOption ? '' : option;
        if (next !== value) onChange(next);
    }
    function commit(option: string) {
        choose(option);
        close();
    }
    /** On leaving the field, keep only an option: an exact name, the one match left, or nothing. */
    function settle() {
        if (committedByKey.current) {
            committedByKey.current = false;
            return close();
        }
        if (text === null) return close();
        if (!text.trim()) return commit('');
        const exact = options.find(option => [option, ...(aliases?.[option] ?? [])].some(n => fold(n) === fold(text)));
        if (exact) return commit(exact);
        if (shown.length === 1) return commit(shown[0]);
        close();
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        selectOnMouseUp.current = false;
        const last = shown.length - 1;
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                if (!open || event.altKey) return show('first');
                setActive(active >= last ? 0 : active + 1);
                return;
            case 'ArrowUp':
                event.preventDefault();
                if (!open) return show('last');
                setActive(active <= 0 ? last : active - 1);
                return;
            case 'Enter':
                if (!open) return;
                event.preventDefault();
                if (activeOption) commit(activeOption);
                else if (shown.length === 1) commit(shown[0]);
                return;
            case 'Escape':
                if (!open) return;
                event.preventDefault();
                close();
                return;
            case 'Tab':
                if (activeOption) {
                    committedByKey.current = true;
                    choose(activeOption);
                }
        }
    }

    return <div className="combo" data-open={open || undefined}>
        <input
            ref={inputRef}
            id={id}
            name={name}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            required={required}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            placeholder={open ? placeholder : emptyOption ?? placeholder}
            value={text ?? value}
            onChange={event => {
                setText(event.target.value);
                setOpen(true);
                setActive(event.target.value.trim() ? 0 : -1);
            }}
            onClick={() => { if (!open) show('chosen'); }}
            onFocus={event => {
                // Typing should replace a chosen value, not add to it.
                selectOnMouseUp.current = true;
                event.currentTarget.select();
            }}
            onMouseUp={event => {
                if (selectOnMouseUp.current) event.preventDefault();
                selectOnMouseUp.current = false;
            }}
            onBlur={settle}
            onKeyDown={onKeyDown}
        />
        <button
            type="button"
            className="combo-toggle"
            tabIndex={-1}
            aria-label={`แสดงรายการ${noun}`}
            aria-expanded={open}
            aria-controls={listId}
            onMouseDown={event => event.preventDefault()}
            onClick={() => {
                if (open) return close();
                inputRef.current?.focus();
                show('chosen');
            }}
        >
            <ChevronDown size={18} aria-hidden="true"/>
        </button>
        <div className="combo-popup" hidden={!open}>
            <ul ref={listRef} id={listId} role="listbox" aria-label={noun}>
                {shown.map((option, index) => <li
                    key={option}
                    id={`${listId}-${index}`}
                    role="option"
                    data-index={index}
                    aria-selected={index === active}
                    data-chosen={option === chosen || undefined}
                    onMouseDown={event => event.preventDefault()}
                    onMouseMove={() => { if (index !== active) setActive(index); }}
                    onClick={() => commit(option)}
                >
                    <span>{highlight(option, text ?? '')}</span>
                    {option === chosen && <Check size={16} aria-hidden="true"/>}
                </li>)}
            </ul>
            {!shown.length && <p className="combo-empty">
                ไม่พบ{noun}ที่ตรงกับ “<b>{text}</b>”
                <small>ลองพิมพ์ให้สั้นลง หรือลบคำค้นเพื่อดูทั้งหมด</small>
            </p>}
        </div>
        <span className="sr-only" role="status" aria-live="polite">
            {open && text !== null && text.trim() ? (shown.length ? `พบ ${shown.length} รายการ` : `ไม่พบ${noun}ที่ตรงกัน`) : ''}
        </span>
    </div>;
}
