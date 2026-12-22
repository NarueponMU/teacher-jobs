'use client';
import { useEffect, useId, useRef, useState } from 'react';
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
    required?: boolean;
    /** Other names people type for an option, e.g. กทม for กรุงเทพมหานคร. */
    aliases?: Readonly<Record<string, readonly string[]>>;
};

const fold = (text: string) => text.toLocaleLowerCase('th').replace(/\s+/g, '');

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
export function Combobox({ id, name, options, value, onChange, noun, placeholder, required, aliases }: ComboboxProps) {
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
    const activeOption = open ? shown[active] : undefined;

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
        list.parentElement?.scrollIntoView({ block: 'nearest' });
    }, [open, active]);

    function show(start: 'chosen' | 'first' | 'last') {
        const chosen = shown.indexOf(value);
        setOpen(true);
        setActive(chosen >= 0 ? chosen : start === 'last' ? shown.length - 1 : start === 'first' ? 0 : -1);
    }
    function close() {
        setOpen(false);
        setText(null);
        setActive(-1);
    }
    function commit(option: string) {
        onChange(option);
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
                    onChange(activeOption);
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
            placeholder={placeholder}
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
                    data-chosen={option === value || undefined}
                    onMouseDown={event => event.preventDefault()}
                    onMouseMove={() => { if (index !== active) setActive(index); }}
                    onClick={() => commit(option)}
                >
                    <span>{highlight(option, text ?? '')}</span>
                    {option === value && <Check size={16} aria-hidden="true"/>}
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
