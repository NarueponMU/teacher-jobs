'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, Send, UserRound, CheckCircle2 } from 'lucide-react';
import type { JobView, Profile, FormField, User } from '@/lib/types';
import { Input, Select, Textarea, FormFeedback, SubmitButton, useMutation, StepProgress } from './form-utils';
export function ApplicationForm({ job, profile, fields, user }: {
    job: JobView;
    profile: Profile;
    fields: FormField[];
    user: User;
}) {
    const mutation = useMutation('applications');
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    return <form className="panel" onSubmit={async (e) => {
            e.preventDefault();
            if (step < 2) {
                setStep(s => s + 1);
                return;
            }
            const f = new FormData(e.currentTarget);
            await mutation.submit({ job_id: job.id, form_version_id: job.form_version_id, answers, consent: f.get('consent') === 'on' });
        }}><StepProgress title="ขั้นตอนสมัครงาน" labels={['ตรวจสอบโปรไฟล์', 'คำถามเพิ่มเติม', 'ยืนยันใบสมัคร']} step={step}/><FormFeedback error={mutation.error}/>{step === 0 && <><h2>ข้อมูลของคุณพร้อมแล้วหรือยัง?</h2><div className="notice info"><UserRound size={20}/><p>ข้อมูลจากโปรไฟล์จะถูกเก็บเป็นสำเนา ณ เวลาส่งใบสมัคร การแก้ไขโปรไฟล์ภายหลังจะไม่เปลี่ยนข้อมูลที่ส่งให้โรงเรียนนี้</p></div><div className="summary-grid"><div><small>ชื่อและนามสกุล</small>{user.name}</div><div><small>อีเมล</small>{user.email}</div><div><small>เบอร์โทรศัพท์</small>{profile.phone}</div><div><small>ประสบการณ์สอน</small>{profile.years} ปี</div><div><small>ระดับการศึกษา</small>{profile.degree} · {profile.major}</div><div><small>สถาบัน</small>{profile.university}</div></div><p className="prose">{profile.summary}</p>{profile.resume_id && <p className="help-text" style={{ marginTop: 15 }}><CheckCircle2 size={14}/> มี Resume แนบจากโปรไฟล์</p>}<Link className="text-link" href="/teacher/profile" style={{ fontSize: 11, marginTop: 15 }}>แก้ไขโปรไฟล์ก่อนสมัคร</Link></>}{step === 1 && <><h2>ให้โรงเรียนได้รู้จักคุณอีกนิด</h2><p className="muted" style={{ fontSize: 12, marginBottom: 23 }}>คำถามสำหรับ {job.title} · {job.school_name}</p>{!fields.length && <div className="notice info"><p>ตำแหน่งนี้ไม่มีคำถามเพิ่มเติม คุณสามารถไปตรวจสอบใบสมัครได้เลย</p></div>}<div className="form-grid">{fields.map(field => { const props = { id: field.id, name: field.id, required: field.required, value: answers[field.id] || '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setAnswers(old => ({ ...old, [field.id]: e.target.value })), label: field.label, wide: true }; return field.type === 'textarea' ? <Textarea key={field.id} {...props} maxLength={5000}/> : field.type === 'select' || field.type === 'yesno' ? <Select key={field.id} {...props}><option value="">เลือกคำตอบ</option>{(field.type === 'yesno' ? ['ใช่', 'ไม่ใช่'] : field.options || []).map(o => <option key={o}>{o}</option>)}</Select> : <Input key={field.id} {...props} maxLength={5000}/>; })}</div></>}{step === 2 && <><h2>ตรวจสอบใบสมัครก่อนส่ง</h2><div className="read-only-info"><strong>{job.title}</strong>{job.school_name} · {job.province}</div><div className="summary-grid"><div><small>ผู้สมัคร</small>{user.name}</div><div><small>ติดต่อ</small>{user.email}</div></div>{fields.map(f => <div key={f.id} className="answer-item"><h4>{f.label}</h4><p className="prose">{answers[f.id] || 'ไม่ได้ระบุ'}</p></div>)}<div className="notice" style={{ marginTop: 20 }}><p>โรงเรียนจะเข้าถึงข้อมูลติดต่อ ประวัติ และเอกสารที่แนบในโปรไฟล์เพื่อพิจารณาใบสมัครนี้ กรุณาตรวจสอบข้อมูลก่อนส่ง</p></div><label className="checkbox-row"><input type="checkbox" name="consent" required/><span>ฉันยืนยันว่าข้อมูลถูกต้อง และยินยอมให้โรงเรียนนี้เข้าถึงข้อมูลใบสมัครเพื่อพิจารณาการจ้างงาน</span></label></>}<div className="form-actions">{step > 0 && <button type="button" className="btn btn-secondary" disabled={mutation.pending} onClick={() => setStep(s => s - 1)}><ArrowLeft size={15}/>ย้อนกลับ</button>}{step < 2 ? <button type="submit" className="btn">{step === 0 ? 'ใช้ข้อมูลนี้ต่อ' : 'ตรวจสอบใบสมัคร'}<ArrowRight size={15}/></button> : <SubmitButton pending={mutation.pending}><Send size={15}/>ยืนยันส่งใบสมัคร</SubmitButton>}</div></form>;
}
