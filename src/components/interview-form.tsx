'use client';
import { useState } from 'react';
import { CalendarPlus, MessageSquarePlus } from 'lucide-react';
import { Input, Select, Textarea, SubmitButton, FormFeedback, useMutation } from './form-utils';
export function InterviewForm({ applicationId }: {
    applicationId: string;
}) {
    const mutation = useMutation('interviews');
    const [open, setOpen] = useState(false);
    return <div style={{ marginTop: 18 }}><button className="btn btn-secondary full" type="button" onClick={() => setOpen(!open)} aria-expanded={open}><CalendarPlus size={16}/>{open ? 'ยกเลิกการสร้างนัด' : 'สร้างนัดสัมภาษณ์'}</button>{open && <form style={{ marginTop: 20 }} onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const result = await mutation.submit({ application_id: applicationId, starts_at: new Date(String(f.get('starts_at')) + ':00+07:00').toISOString(), mode: f.get('mode'), location: f.get('location'), details: f.get('details') });
                if (result)
                    setOpen(false);
            }}><FormFeedback error={mutation.error}/><div className="form-grid"><Input name="starts_at" label="วันและเวลา (ประเทศไทย)" type="datetime-local" required wide/><Select name="mode" label="รูปแบบ" defaultValue="ONLINE" wide><option value="ONLINE">ออนไลน์</option><option value="ONSITE">ที่โรงเรียน</option></Select><Input name="location" label="สถานที่ / ลิงก์ประชุม" required minLength={3} maxLength={200} wide/><Textarea name="details" label="รายละเอียดและสิ่งที่ต้องเตรียม" maxLength={12000}/></div><div className="form-actions"><SubmitButton pending={mutation.pending}>ส่งนัดสัมภาษณ์</SubmitButton></div></form>}</div>;
}
export function InternalNoteForm({ applicationId }: {
    applicationId: string;
}) {
    const mutation = useMutation('applications/notes');
    return <form onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            const result = await mutation.submit({ id: applicationId, body: f.get('body') });
            if (result)
                form.reset();
        }}><FormFeedback error={mutation.error}/><Textarea label="เพิ่มบันทึกภายใน" name="body" required maxLength={5000} placeholder="เฉพาะทีมโรงเรียนของคุณที่เห็นข้อความนี้" rows={3}/><div className="form-actions"><SubmitButton pending={mutation.pending}><MessageSquarePlus size={15}/>เพิ่มบันทึก</SubmitButton></div></form>;
}
