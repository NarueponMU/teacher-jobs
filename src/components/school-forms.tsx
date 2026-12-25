'use client';
import { useState } from 'react';
import { CheckCircle2, School as SchoolIcon, ShieldCheck, Save } from 'lucide-react';
import type { School } from '@/lib/types';
import { provinces, schoolTypes } from '@/messages/th';
import { asksForPapers } from '@/services/rules';
import { Input, Select, Textarea, useMutation, FormFeedback, SubmitButton, DocumentUpload } from './form-utils';
export function SchoolForm({ school }: {
    school: School | null;
}) { const mutation = useMutation('schools'); return <form className="panel" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); await mutation.submit({ ...Object.fromEntries(f.entries()), ...(school ? { id: school.id } : {}) }); }}><FormFeedback error={mutation.error}/><div className="form-section-title"><span className="subject-icon"><SchoolIcon size={18}/></span><h2>ข้อมูลพื้นฐานโรงเรียน</h2></div>{school?.verification === 'VERIFIED' && <div className="notice"><p>หากเปลี่ยนชื่อ จังหวัด หรือประเภทโรงเรียน ต้องส่งยืนยันข้อมูลใหม่ ประกาศงานจะหยุดแสดงจนกว่าข้อมูลใหม่จะผ่านการตรวจสอบ</p></div>}<div className="form-grid"><Input label="ชื่อโรงเรียนภาษาไทย" name="name" defaultValue={school?.name} required minLength={3} maxLength={200} wide/><Select name="school_type" label="ประเภทโรงเรียน" defaultValue={school?.school_type || ''} required><option value="">เลือกประเภทโรงเรียน</option>{schoolTypes.map(t => <option key={t}>{t}</option>)}</Select><Select label="จังหวัด" name="province" defaultValue={school?.province || ''} required><option value="">เลือกจังหวัด</option>{provinces.map(p => <option key={p}>{p}</option>)}</Select><Input label="อำเภอ / เขต" name="district" defaultValue={school?.district} required maxLength={200}/><Input label="เว็บไซต์โรงเรียน" type="url" name="website" defaultValue={school?.website} maxLength={200} placeholder="https://..."/><Textarea label="แนะนำโรงเรียนและวัฒนธรรมการทำงาน" name="about" defaultValue={school?.about} required minLength={20} maxLength={12000}/><Textarea label="สวัสดิการและการดูแลบุคลากร" name="benefits" defaultValue={school?.benefits} maxLength={12000} help="แยกแต่ละสวัสดิการด้วยบรรทัดใหม่"/></div><div className="form-actions">{mutation.success && <p role="status" className="form-saved"><CheckCircle2 size={18} aria-hidden="true"/>{mutation.success}</p>}<SubmitButton pending={mutation.pending}><Save size={16}/>{!school || asksForPapers(school) ? 'บันทึกและไปยืนยันโรงเรียน' : 'บันทึกข้อมูลโรงเรียน'}</SubmitButton></div></form>; }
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
export function ReviewSchool({ id }: {
    id: string;
}) { const mutation = useMutation('admin'); const [note, setNote] = useState(''); return <div><FormFeedback error={mutation.error} success={mutation.success}/><div className="verification-actions"><button className="btn small" disabled={mutation.pending} onClick={() => mutation.submit({ action: 'verify', id, note })}>อนุมัติโรงเรียน</button><input aria-label="เหตุผลหรือข้อมูลที่ต้องการเพิ่มเติม" value={note} onChange={e => setNote(e.target.value)} placeholder="ระบุข้อมูลที่ต้องการเพิ่มเติม" maxLength={5000}/><button className="btn btn-secondary small" disabled={mutation.pending} onClick={() => mutation.submit({ action: 'needs-info', id, note })}>ขอข้อมูลเพิ่มเติม</button></div></div>; }
