'use client';
import { useState, useRef, useEffect, useId } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, UploadCloud, FileText } from 'lucide-react';
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { api } from './actions';
import { MAX_PDF_BYTES, MAX_PDF_MB, PDF_SIZE_ERROR } from '@/lib/document-limits';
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
export function Input({ label, help, wide = false, ...props }: InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    help?: string;
    wide?: boolean;
}) { return <div className={`field ${wide ? 'wide' : ''}`}><label htmlFor={props.id || props.name}>{label}{props.required && <span className="required">*</span>}</label><input id={props.id || props.name} {...props}
        aria-describedby={[props['aria-describedby'], help && `${props.id || props.name}-hint`].filter(Boolean).join(' ') || undefined}/>
        {help && <small id={`${props.id || props.name}-hint`}>{help}</small>}</div>; }
export function Select({ label, children, wide = false, ...props }: SelectHTMLAttributes<HTMLSelectElement> & {
    label: string;
    wide?: boolean;
    children: ReactNode;
}) { return <div className={`field ${wide ? 'wide' : ''}`}><label htmlFor={props.id || props.name}>{label}{props.required && <span className="required">*</span>}</label><select id={props.id || props.name} {...props}>{children}</select></div>; }
export function Textarea({ label, help, wide = true, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label: string;
    help?: string;
    wide?: boolean;
}) { return <div className={`field ${wide ? 'wide' : ''}`}><label htmlFor={props.id || props.name}>{label}{props.required && <span className="required">*</span>}</label><textarea id={props.id || props.name} {...props}
        aria-describedby={[props['aria-describedby'], help && `${props.id || props.name}-hint`].filter(Boolean).join(' ') || undefined}/>
        {help && <small id={`${props.id || props.name}-hint`}>{help}</small>}</div>; }
export const splitTags = (value: FormDataEntryValue | null) => String(value || '').split(',').map(s => s.trim()).filter(Boolean);
export function DocumentUpload({ value, onChange, label = 'Resume PDF' }: {
    value: string | null;
    onChange: (id: string) => void;
    label?: string;
}) {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const id = useId();
    return <div><label htmlFor={id} className="help-text" style={{ marginBottom: 8 }}>{label}</label><div className="upload-box">{value ? <FileText size={27}/> : <UploadCloud size={27}/>}<div style={{ minWidth: 0, flex: 1 }}><p>{name || (value ? 'มีเอกสารแล้ว เลือกไฟล์ใหม่เพื่อแทนที่' : 'แนบเอกสาร PDF')}</p><small id={`${id}-hint`}>ขนาดไม่เกิน {MAX_PDF_MB} MB · เก็บเป็นเอกสารส่วนตัว</small>{value && <a href={`/api/documents/${value}`} target="_blank" rel="noreferrer" className="text-link" style={{ fontSize: 10, display: 'block' }}>เปิดเอกสารปัจจุบัน</a>}</div><input ref={input} id={id} aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`} aria-invalid={error ? true : undefined} type="file" accept="application/pdf,.pdf" disabled={pending} onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file)
                return;
            if (file.size > MAX_PDF_BYTES) {
                setError(PDF_SIZE_ERROR);
                e.target.value = '';
                return;
            }
            setPending(true);
            setError('');
            const data = new FormData();
            data.set('file', file);
            try {
                const response = await fetch('/api/documents', { method: 'POST', body: data });
                const result = await response.json();
                if (!response.ok)
                    throw new Error(result.error);
                onChange(result.id);
                setName(result.name);
            }
            catch (error) {
                setError((error as Error).message);
            }
            finally {
                setPending(false);
                if (input.current)
                    input.current.value = '';
            }
        }}/></div>{pending && <small role="status" className="help-text">กำลังอัปโหลด…</small>}{error && <p id={`${id}-error`} role="alert" className="inline-error">{error}</p>}</div>;
}
