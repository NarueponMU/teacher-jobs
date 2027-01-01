'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { MIN_REASON } from '@/services/rules';
import { FormFeedback, SubmitButton, Textarea, useMutation } from './form-utils';
/** A button for a step that has to say why: it asks for the words first and sends them as `note`. */
export function ReasonButton({ endpoint, data, children, title, about, label, action, variant = 'secondary' }: {
    endpoint: string;
    data: object;
    children: ReactNode;
    title: string;
    /** What happens next, and who will read the words. */
    about: string;
    label: string;
    /** What the button that sends it says. */
    action: string;
    variant?: string;
}) {
    const { pending, error, success, submit, setError } = useMutation(endpoint);
    const [asking, setAsking] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null), id = useId();
    useEffect(() => {
        if (!asking)
            return;
        const element = dialog.current!;
        element.showModal();
        element.querySelector('textarea')!.focus();
        return () => element.close();
    }, [asking]);
    const close = () => { setAsking(false); setError(''); };
    return <><button className={`btn btn-${variant}`} onClick={() => setAsking(true)}>{children}</button>
        {success && <span className="inline-success" role="status"><CheckCircle2 size={14}/>{success}</span>}
        {asking && <dialog ref={dialog} className="dialog confirm-dialog" onCancel={close} aria-labelledby={`${id}-title`}>
            <button type="button" className="icon-button dialog-close" onClick={close} aria-label="ยกเลิก"><X size={20}/></button>
            <h2 id={`${id}-title`}>{title}</h2><p>{about}</p>
            <form onSubmit={async event => {
                event.preventDefault();
                if (await submit({ ...data, note: new FormData(event.currentTarget).get('note') }))
                    setAsking(false);
            }}>
                <FormFeedback error={error}/>
                <Textarea id={`${id}-note`} name="note" label={label} required minLength={MIN_REASON} maxLength={1000} rows={4}/>
                <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={close}>ยกเลิก</button><SubmitButton pending={pending}>{action}</SubmitButton></div>
            </form>
        </dialog>}</>;
}
