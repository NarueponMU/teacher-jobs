'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, LoaderCircle, CheckCircle2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { signInHref } from '@/lib/sign-in';
import type { Role } from '@/lib/types';
export const CONNECTION_ERROR = 'เชื่อมต่อไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง';
export async function api(url: string, data: unknown) {
    const response = await fetch('/api/' + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .catch(() => { throw new Error(CONNECTION_ERROR); });
    // A proxy or a crash can answer with a page instead of JSON.
    const result = await response.json().catch(() => ({}));
    if (!response.ok)
        throw new Error(result.error || 'ไม่สามารถดำเนินการได้');
    return result as {
        redirect?: string;
        message?: string;
        id?: string;
        user?: { role: string };
    };
}
/** Asks before something that cannot simply be taken back. Keep it outside a form, or its buttons would send that form. */
export function Confirmation({ title = 'ยืนยันการดำเนินการ', action = 'ยืนยัน', children, onCancel, onConfirm }: {
    title?: string;
    /** What the button that goes on says. */
    action?: string;
    children: ReactNode;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
    return <dialog ref={dialog} className="dialog confirm-dialog" onCancel={onCancel} aria-labelledby="confirm-title">
  <button autoFocus className="icon-button dialog-close" onClick={onCancel} aria-label="ยกเลิก"><X size={20}/></button>
  <h2 id="confirm-title">{title}</h2>{children}
  <div className="form-actions"><button className="btn btn-secondary" onClick={onCancel}>ยกเลิก</button><button className="btn" onClick={onConfirm}>{action}</button></div>
 </dialog>;
}
export function ActionButton({ endpoint, data, children, variant = 'secondary', confirm, className = '' }: {
    endpoint: string;
    data: unknown;
    children: ReactNode;
    variant?: string;
    confirm?: string;
    className?: string;
}) {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [confirming, setConfirming] = useState(false);
    async function execute() {
        setPending(true);
        setError('');
        setConfirming(false);
        try {
            const result = await api(endpoint, data);
            if (result.redirect) {
                router.push(result.redirect);
                router.refresh();
            }
            else {
                setSuccess(result.message || 'บันทึกแล้ว');
                router.refresh();
            }
        }
        catch (error) {
            setError((error as Error).message);
        }
        finally {
            setPending(false);
        }
    }
    return <><button className={`btn btn-${variant} ${className}`} disabled={pending} onClick={() => confirm ? setConfirming(true) : execute()}>{pending ? <LoaderCircle size={16} className="spin"/> : null}{children}</button>
 {error && <p className="inline-error" role="alert">{error}</p>}{success && <span className="inline-success" role="status"><CheckCircle2 size={14}/>{success}</span>}
 {confirming && <Confirmation onCancel={() => setConfirming(false)} onConfirm={execute}><p>{confirm}</p></Confirmation>}</>;
}
/** The job whose card to show when the visitor is back from signing in, and why it is not saved if it is not. */
let returningTo: { id: string; error: string } | undefined;
/** Saves the job a visitor picked before signing in. They go back to its card either way, where the button shows the outcome. */
export async function saveAfterSignIn(id: string, role: string | undefined) {
    const error = role === 'TEACHER' ? await api('saved', { id, saved: true }).then(() => '', () => 'ยังไม่ได้บันทึก กดบันทึกอีกครั้ง') : 'บันทึกได้เฉพาะบัญชีคุณครู';
    returningTo = { id, error };
}
/** For teachers, and for visitors, who are asked to sign in first. Another account that comes back from there is told why
 *  the job is not saved; otherwise it sees nothing here. */
export function SaveButton({ id, saved, viewer }: {
    id: string;
    saved: boolean;
    viewer?: Role;
}) {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(() => returningTo?.id === id && !saved ? returningTo.error : '');
    const button = useRef<HTMLButtonElement>(null);
    const reason = useRef<HTMLElement>(null);
    useEffect(() => {
        if (returningTo?.id !== id)
            return;
        returningTo = undefined;
        const target = button.current ?? reason.current;
        target?.scrollIntoView({ block: 'center' });
        target?.focus({ preventScroll: true });
    }, [id]);
    if (viewer && viewer !== 'TEACHER')
        return error && <span className="save-wrapper"><small ref={reason} role="alert" tabIndex={-1} className="inline-error">{error}</small></span>;
    return <span className="save-wrapper"><button ref={button} className={`icon-button bookmark ${saved ? 'is-saved' : ''}`} aria-label={saved ? 'เลิกบันทึกงาน' : 'บันทึกงาน'} aria-pressed={saved} disabled={pending} onClick={async () => {
            if (!viewer) {
                router.push(signInHref('/login', window.location.pathname + window.location.search, id));
                return;
            }
            setPending(true);
            setError('');
            try {
                await api('saved', { id });
                router.refresh();
            }
            catch (error) {
                setError((error as Error).message);
            }
            finally {
                setPending(false);
            }
        }}><Bookmark size={19} fill={saved ? 'currentColor' : 'none'}/></button>{error && <small role="alert" className="inline-error">{error}</small>}</span>;
}
