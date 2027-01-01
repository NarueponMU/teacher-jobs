'use client';
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { School } from '@/lib/types';
import { Textarea, useMutation, FormFeedback, SubmitButton, DocumentUpload } from './form-utils';
export function VerificationForm({ school }: {
    school: School;
}) {
    const mutation = useMutation('schools/verification');
    const [document, setDocument] = useState<string | null>(null);
    return <form className="panel" onSubmit={async (e) => {
            e.preventDefault();
            if (!document) {
                mutation.setError('กรุณาแนบเอกสารก่อนส่งตรวจสอบ');
                return;
            }
            const f = new FormData(e.currentTarget);
            await mutation.submit({ school_id: school.id, evidence_id: document, note: f.get('note') });
        }}><FormFeedback error={mutation.error} success={mutation.success}/><h2>ส่งหลักฐานยืนยันโรงเรียน</h2><div className="notice info"><ShieldCheck size={20}/><p>แนบหนังสือรับรองของโรงเรียนหรือหนังสือมอบหมายผู้ดำเนินการ ปิดบังเลขบัตรประชาชนและข้อมูลส่วนบุคคลที่ไม่จำเป็นก่อนอัปโหลด เอกสารนี้จะเปิดให้เฉพาะเจ้าของและแอดมินตรวจสอบ</p></div><DocumentUpload value={document} onChange={setDocument} label="เอกสารยืนยันโรงเรียน (PDF)"/><div style={{ marginTop: 23 }}><Textarea label="หมายเหตุถึงผู้ตรวจสอบ" name="note" maxLength={5000} placeholder="เช่น ชื่อผู้ประสานงานและความเกี่ยวข้องกับโรงเรียน"/></div><div className="form-actions"><SubmitButton pending={mutation.pending}>ส่งตรวจสอบโรงเรียน</SubmitButton></div></form>;
}
export function ReviewSchool({ id, submission }: {
    id: string;
    /** The papers on this page, for they may have been replaced by the time it is decided. */
    submission?: string;
}) { const mutation = useMutation('admin'); const [note, setNote] = useState(''); return <div><FormFeedback error={mutation.error} success={mutation.success}/><div className="verification-actions"><button className="btn small" disabled={mutation.pending} onClick={() => mutation.submit({ action: 'verify', id, note, submission })}>อนุมัติโรงเรียน</button><input aria-label="เหตุผลหรือข้อมูลที่ต้องการเพิ่มเติม" value={note} onChange={e => setNote(e.target.value)} placeholder="ระบุข้อมูลที่ต้องการเพิ่มเติม" maxLength={5000}/><button className="btn btn-secondary small" disabled={mutation.pending} onClick={() => mutation.submit({ action: 'needs-info', id, note, submission })}>ขอข้อมูลเพิ่มเติม</button></div></div>; }
