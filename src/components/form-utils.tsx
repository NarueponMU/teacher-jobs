'use client';
import { useState, useRef, useEffect, useId } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, UploadCloud, FileText, CircleAlert, X } from 'lucide-react';
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { api, CONNECTION_ERROR } from './actions';
import { MAX_PDF_BYTES, MAX_PDF_MB, PDF_SIZE_ERROR } from '@/lib/document-limits';
import { withTag } from '@/lib/profile-form';
export function useMutation(endpoint: string) {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    async function submit(data: unknown, redirectOverride?: string, beforeLeaving?: (result: Awaited<ReturnType<typeof api>>) => Promise<void>) {
        setError('');
        setSuccess('');
        setPending(true);
        try {
            const result = await api(endpoint, data);
            await beforeLeaving?.(result);
            const destination = redirectOverride || result.redirect;
            if (destination) {
                router.push(destination);
                router.refresh();
            }
            else {
                setSuccess(result.message || 'บันทึกเรียบร้อยแล้ว');
                router.refresh();
            }
            return result;
        }
        catch (error) {
            setError((error as Error).message);
            return null;
        }
        finally {
            setPending(false);
        }
    }
    return { pending, error, success, submit, setError };
}
export function FormFeedback({ error, success }: {
    error?: string;
    success?: string;
}) {
    const errorBox = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error) errorBox.current?.focus(); }, [error]);
    return <>{error && <div ref={errorBox} role="alert" className="form-error" tabIndex={-1}>{error}</div>}
        {success && <div role="status" className="form-success">{success}</div>}</>;
}

export function StepProgress({ title, labels, step }: { title: string; labels: string[]; step: number }) {
    const current = useRef<HTMLLIElement>(null);
    const previous = useRef(step);
    useEffect(() => {
        if (previous.current !== step) current.current?.focus();
        previous.current = step;
    }, [step]);
    return <ol className="wizard-steps" aria-label={title}>
        {labels.map((label, index) => <li key={label} className={`wizard-step ${index === step ? 'active' : index < step ? 'done' : ''}`}
            ref={index === step ? current : undefined} tabIndex={index === step ? -1 : undefined} aria-current={index === step ? 'step' : undefined}>
            <span aria-hidden="true">{index + 1}</span><div>{label}{index === step && <small>ขั้นที่ {step + 1} จาก {labels.length}</small>}</div>
        </li>)}
    </ol>;
}
export function SubmitButton({ pending, children = 'บันทึกข้อมูล', className = '' }: {
    pending: boolean;
    children?: ReactNode;
    className?: string;
}) { return <button className={`btn ${className}`} type="submit" disabled={pending}>{pending && <LoaderCircle size={16} className="spin"/>}{children}</button>; }
/** What a field says about itself below the control. An error replaces nothing: the hint stays, because it often holds the answer. */
export interface FieldNotes {
    help?: string;
    /** What to do to put the answer right. */
    error?: string;
    /** Marks a field that may stay empty, among others that may not. */
    optional?: boolean;
}
const notesId = (id: string | undefined, { help, error }: FieldNotes, other?: string) => [other, help && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
export function FieldError({ id, children }: { id: string; children?: string }) { return children ? <p id={`${id}-error`} className="field-error"><CircleAlert size={16} aria-hidden="true"/>{children}</p> : null; }
function LabelText({ children, required, optional }: { children: ReactNode; required?: boolean; optional?: boolean }) { return <>{children}{required && <span className="required">*</span>}{optional && <span className="optional"> (ไม่บังคับ)</span>}</>; }
/** The label above a control and the notes below it. */
export function Field({ id, label, required, wide, help, error, optional, children }: FieldNotes & { id?: string; label: ReactNode; required?: boolean; wide?: boolean; children: ReactNode }) {
    return <div className={`field ${wide ? 'wide' : ''}`} data-invalid={error ? '' : undefined}><label htmlFor={id}><LabelText required={required} optional={optional}>{label}</LabelText></label>{children}
        {help && <small id={`${id}-hint`}>{help}</small>}{error && <FieldError id={id!}>{error}</FieldError>}</div>;
}
/** Counts down once the end is near, so a long answer never stops without a word. */
function Remaining({ value, max }: { value: unknown; max?: number }) {
    const left = max && typeof value === 'string' && value.length >= max * .8 ? max - value.length : null;
    return left === null ? null : <small className="field-remaining">{left ? `เหลืออีก ${left.toLocaleString('th-TH')} ตัวอักษร` : 'ครบความยาวที่รับได้แล้ว'}</small>;
}
export function Input({ label, help, error, optional, wide = false, ...props }: InputHTMLAttributes<HTMLInputElement> & FieldNotes & {
    label: string;
    wide?: boolean;
}) { const id = props.id || props.name; return <Field {...{ id, label, help, error, optional, wide }} required={props.required}><input id={id} {...props} aria-invalid={props['aria-invalid'] ?? !!error}
        aria-describedby={notesId(id, { help, error }, props['aria-describedby'])}/><Remaining value={props.value} max={props.maxLength}/></Field>; }
export function Select({ label, children, help, error, optional, wide = false, ...props }: SelectHTMLAttributes<HTMLSelectElement> & FieldNotes & {
    label: string;
    wide?: boolean;
    children: ReactNode;
}) { const id = props.id || props.name; return <Field {...{ id, label, help, error, optional, wide }} required={props.required}><select id={id} {...props} aria-invalid={!!error} aria-describedby={notesId(id, { help, error }, props['aria-describedby'])}>{children}</select></Field>; }
export function Textarea({ label, help, error, optional, wide = true, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldNotes & {
    label: string;
    wide?: boolean;
}) { const id = props.id || props.name; return <Field {...{ id, label, help, error, optional, wide }} required={props.required}><textarea id={id} {...props} aria-invalid={!!error}
        aria-describedby={notesId(id, { help, error }, props['aria-describedby'])}/><Remaining value={props.value} max={props.maxLength}/></Field>; }
export interface Choice { value: string; label: string; icon?: ReactNode; subject?: string; kind?: string }
/** One answer out of a few, all of them in view. */
export function Choices({ name, label, options, value, onChange, required, help, error, optional, className = '' }: FieldNotes & {
    name: string;
    label: string;
    options: readonly Choice[];
    value: string;
    onChange: (value: string) => void;
    required?: boolean;
    className?: string;
}) {
    return <fieldset id={name} className={`field wide choices ${className}`} data-invalid={error ? '' : undefined} aria-describedby={notesId(name, { help, error })}>
        <legend><LabelText required={required} optional={optional}>{label}</LabelText></legend>
        <div className="choices-list">{options.map(option => <label key={option.value} className="choice" data-subject={option.subject} data-kind={option.kind}>
            <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)}/>
            {option.icon}<span>{option.label}</span>
        </label>)}</div>
        {help && <small id={`${name}-hint`}>{help}</small>}<FieldError id={name}>{error}</FieldError>
    </fieldset>;
}
/** The answers of a field that takes several, each with a button that takes it out again. */
export function Picked({ label, items, onRemove }: { label: string; items: string[]; onRemove: (item: string) => void }) {
    return items.length ? <ul className="picked" aria-label={label}>{items.map(item => <li key={item}><button type="button" aria-label={`นำ ${item} ออก`} onClick={() => onRemove(item)}>{item}<X size={15} aria-hidden="true"/></button></li>)}</ul> : null;
}
/** A list built one entry at a time: Enter or a comma adds what was typed, and so does leaving the field. */
export function TagInput({ id, label, value, onChange, listLabel, suggestions = [], suggestionsLabel, ...rest }: Pick<FieldNotes, 'help'> & {
    id: string;
    label: string;
    value: string[];
    onChange: (tags: string[]) => void;
    listLabel: string;
    suggestions?: string[];
    suggestionsLabel?: string;
    placeholder?: string;
}) {
    const [typed, setTyped] = useState('');
    const field = useRef<HTMLInputElement>(null);
    const add = (text: string) => { const next = withTag(value, text); if (next.length !== value.length) onChange(next); setTyped(''); };
    const offered = suggestions.filter(tag => !value.some(old => old.toLowerCase() === tag.toLowerCase()));
    return <div className="field wide"><label htmlFor={id}>{label}</label>
        <Picked label={listLabel} items={value} onRemove={tag => { onChange(value.filter(old => old !== tag)); field.current?.focus(); }}/>
        <div className="tag-entry"><input ref={field} id={id} type="text" value={typed} maxLength={1000} placeholder={rest.placeholder} enterKeyHint="done" autoComplete="off" aria-describedby={rest.help && `${id}-hint`}
            onChange={e => e.target.value.includes(',') ? add(e.target.value) : setTyped(e.target.value)} onBlur={() => typed && add(typed)}
            onKeyDown={e => {
                if (e.key === 'Enter' && typed.trim() && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    add(typed);
                }
            }}/><button type="button" className="btn btn-secondary" disabled={!typed.trim()} onMouseDown={e => e.preventDefault()} onClick={() => { add(typed); field.current?.focus(); }}>เพิ่ม</button></div>
        {rest.help && <small id={`${id}-hint`}>{rest.help}</small>}
        {offered.length > 0 && <div className="tag-offers" role="group" aria-label={suggestionsLabel}><span>{suggestionsLabel}</span>{offered.map(tag => <button key={tag} type="button" onClick={() => onChange(withTag(value, tag))}>{tag}</button>)}</div>}
    </div>;
}
export function DocumentUpload({ value, onChange, label = 'Resume PDF', name: savedName = '' }: {
    value: string | null;
    onChange: (id: string) => void;
    label?: string;
    /** The file's name, when it was uploaded on an earlier visit. */
    name?: string;
}) {
    const [name, setName] = useState(savedName);
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const id = useId();
    async function upload(file: File) {
        if (file.size > MAX_PDF_BYTES)
            return setError(PDF_SIZE_ERROR);
        setPending(true);
        setError('');
        const data = new FormData();
        data.set('file', file);
        try {
            const response = await fetch('/api/documents', { method: 'POST', body: data }).catch(() => { throw new Error(CONNECTION_ERROR); });
            const result = await response.json().catch(() => ({}));
            if (!response.ok)
                throw new Error(result.error || 'อัปโหลดไม่สำเร็จ กรุณาลองอีกครั้ง');
            onChange(result.id);
            setName(result.name);
        }
        catch (error) {
            setError((error as Error).message);
        }
        finally {
            setPending(false);
        }
    }
    // The file field lies over the whole box: a click or a dropped file lands on it anywhere.
    return <div className="upload" data-invalid={error ? '' : undefined}>
        <label className="upload-box" aria-busy={pending}>
            <input id={id} type="file" accept="application/pdf,.pdf" disabled={pending} aria-label={label} aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`} aria-invalid={!!error} onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file)
                    void upload(file);
            }}/>
            {pending ? <LoaderCircle size={26} className="spin" aria-hidden="true"/> : value ? <FileText size={26} aria-hidden="true"/> : <UploadCloud size={26} aria-hidden="true"/>}
            <span className="upload-text"><b>{pending ? 'กำลังอัปโหลด…' : value ? name || 'แนบเอกสารแล้ว' : `เลือกไฟล์ ${label}`}</b><small id={`${id}-hint`}>{value ? 'เลือกไฟล์ใหม่เพื่อแทนที่' : `PDF ไม่เกิน ${MAX_PDF_MB} MB เก็บเป็นเอกสารส่วนตัว`}</small></span>
        </label>
        <span className="sr-only" role="status">{pending ? 'กำลังอัปโหลด' : value && name ? `แนบ ${name} แล้ว` : ''}</span>
        {value && !pending && <a href={`/api/documents/${value}`} target="_blank" rel="noreferrer" className="text-link">เปิดเอกสารที่แนบ</a>}
        {error && <p id={`${id}-error`} role="alert" className="field-error"><CircleAlert size={16} aria-hidden="true"/>{error}</p>}
    </div>;
}
