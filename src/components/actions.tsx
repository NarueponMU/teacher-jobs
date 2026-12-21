'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, LoaderCircle, CheckCircle2, X } from 'lucide-react';
import type { ReactNode } from 'react';
export async function api(url: string, data: unknown) {
    const response = await fetch('/api/' + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await response.json();
    if (!response.ok)
        throw new Error(result.error || 'ไม่สามารถดำเนินการได้');
    return result as {
        redirect?: string;
        message?: string;
        id?: string;
    };
}
function Confirmation({ message, onCancel, onConfirm }: {
    message: string;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
    return <dialog ref={dialog} className="dialog confirm-dialog" onCancel={onCancel} aria-labelledby="confirm-title">
  <button autoFocus className="icon-button dialog-close" onClick={onCancel} aria-label="ยกเลิก"><X size={20}/></button>
  <h2 id="confirm-title">ยืนยันการดำเนินการ</h2><p>{message}</p>
  <div className="form-actions"><button className="btn btn-secondary" onClick={onCancel}>ยกเลิก</button><button className="btn" onClick={onConfirm}>ยืนยัน</button></div>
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
 {confirming && <Confirmation message={confirm || ''} onCancel={() => setConfirming(false)} onConfirm={execute}/>}</>;
}
export function SaveButton({ id, saved, loggedIn }: {
    id: string;
    saved: boolean;
    loggedIn: boolean;
}) {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    return <span className="save-wrapper"><button className={`icon-button bookmark ${saved ? 'is-saved' : ''}`} aria-label={saved ? 'เลิกบันทึกงาน' : 'บันทึกงาน'} aria-pressed={saved} disabled={pending} onClick={async () => {
            if (!loggedIn) {
                router.push('/login?next=' + encodeURIComponent('/jobs/' + id));
                return;
            }
            setPending(true);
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
