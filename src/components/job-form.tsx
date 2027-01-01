'use client';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2, ChevronUp, ChevronDown, Save, FileText } from 'lucide-react';
import type { FormField, JobView, Subject } from '@/lib/types';
import { json } from '@/lib/types';
import { levels, jobTypes } from '@/messages/th';
import { salary, localDateTime } from '@/lib/format';
import { MAX_SALARY } from '@/services/rules';
import { Input, Select, Textarea, useMutation, SubmitButton, FormFeedback, StepProgress } from './form-utils';
interface Draft {
    title: string;
    subject_id: string;
    level: string;
    description: string;
    requirements: string;
    min_degree: string;
    min_years: number;
    requires_license: boolean;
    salary_min: string;
    salary_max: string;
    job_type: string;
    vacancies: number;
    skills: string;
    opens_at: string;
    closes_at: string;
}
export function JobForm({ schoolId, subjects, job, initialFields = [] }: {
    schoolId: string;
    subjects: Subject[];
    job?: JobView;
    initialFields?: FormField[];
}) {
    const mutation = useMutation('jobs');
    const form = useRef<HTMLFormElement>(null);
    const [step, setStep] = useState(0);
    const [data, setData] = useState<Draft>(() => ({ title: job?.title || '', subject_id: job?.subject_id || '', level: job?.level || '', description: job?.description || '', requirements: job?.requirements || '', min_degree: job?.min_degree || 'ปริญญาตรี', min_years: job?.min_years || 0, requires_license: !!job?.requires_license, salary_min: job?.salary_min?.toString() || '', salary_max: job?.salary_max?.toString() || '', job_type: job?.job_type || 'งานประจำ', vacancies: job?.vacancies || 1, skills: json<string[]>(job?.skills, []).join(', '), opens_at: localDateTime(job?.opens_at || new Date().toISOString()), closes_at: localDateTime(job?.closes_at || new Date(Date.now() + 30 * 86400000).toISOString()) }));
    const [fields, setFields] = useState<FormField[]>(initialFields);
    const update = (key: keyof Draft, value: string | number | boolean) => setData(d => ({ ...d, [key]: value }));
    const text = (key: keyof Draft) => ({ name: key, value: String(data[key]), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => update(key, e.target.value) });
    const number = (key: keyof Draft) => ({ name: key, value: Number(data[key]), onChange: (e: React.ChangeEvent<HTMLInputElement>) => update(key, Number(e.target.value)) });
    function move(index: number, by: number) {
        setFields(old => {
            const next = [...old];
            if (index + by < 0 || index + by >= next.length)
                return next;
            [next[index], next[index + by]] = [next[index + by], next[index]];
            return next;
        });
    }
    const changeField = (index: number, patch: Partial<FormField>) => setFields(old => old.map((f, i) => i === index ? { ...f, ...patch } : f));
    return <form className="panel" ref={form} onSubmit={async (e) => {
            e.preventDefault();
            if (step !== 4) {
                if (form.current?.reportValidity())
                    setStep(s => Math.min(4, s + 1));
                return;
            }
            await mutation.submit({ ...data, school_id: schoolId, ...(job ? { id: job.id } : {}), salary_min: data.salary_min ? Number(data.salary_min) : null, salary_max: data.salary_max ? Number(data.salary_max) : null, skills: data.skills.split(',').map(s => s.trim()).filter(Boolean), opens_at: new Date(data.opens_at + ':00+07:00').toISOString(), closes_at: new Date(data.closes_at + ':00+07:00').toISOString(), fields });
        }}><StepProgress title="ขั้นตอนสร้างประกาศ" labels={['ตำแหน่งงาน', 'คุณสมบัติ', 'รายละเอียด', 'แบบฟอร์ม', 'ตรวจสอบ']} step={step}/><FormFeedback error={mutation.error}/>
 {step === 0 && <><h2>เริ่มจากตำแหน่งที่คุณกำลังมองหา</h2><div className="form-grid"><Input label="ชื่อตำแหน่ง" {...text('title')} required minLength={3} maxLength={200} wide placeholder="เช่น ครูคณิตศาสตร์ ระดับมัธยมศึกษา"/><Select label="กลุ่มสาระ" {...text('subject_id')} required><option value="">เลือกกลุ่มสาระ</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select><Select label="ระดับชั้น" {...text('level')} required><option value="">เลือกระดับชั้น</option>{levels.map(l => <option key={l}>{l}</option>)}</Select><Select label="รูปแบบการจ้างงาน" {...text('job_type')} required>{jobTypes.map(t => <option key={t}>{t}</option>)}</Select><Input label="จำนวนอัตรา" type="number" {...number('vacancies')} min={1} max={1000} required/></div></>}
 {step === 1 && <><h2>คุณสมบัติที่จำเป็นและทักษะที่มองหา</h2><div className="form-grid"><Select label="คุณวุฒิขั้นต่ำ" {...text('min_degree')} required>{['ไม่จำกัด', 'ปริญญาตรี', 'ปริญญาโท', 'ปริญญาเอก'].map(d => <option key={d}>{d}</option>)}</Select><Input label="ประสบการณ์ขั้นต่ำ (ปี)" type="number" {...number('min_years')} min={0} max={60} required help="ระบุ 0 หากยินดีรับครูจบใหม่"/><div className="field"><label>ใบอนุญาตประกอบวิชาชีพ</label><label className="checkbox-row" style={{ marginTop: 16 }}><input type="checkbox" checked={data.requires_license} onChange={e => update('requires_license', e.target.checked)}/><span>ต้องมีใบอนุญาตที่ยังไม่หมดอายุ</span></label></div><Textarea label="คุณสมบัติที่ต้องการ" {...text('requirements')} maxLength={12000} placeholder="แยกคุณสมบัติจำเป็นและคุณสมบัติที่พิจารณาเป็นพิเศษให้ชัดเจน"/><Input label="ทักษะที่เกี่ยวข้อง" {...text('skills')} maxLength={6000} wide help="คั่นด้วยจุลภาค เช่น Google Classroom, การออกแบบการเรียนรู้"/></div></>}
 {step === 2 && <><h2>ให้คุณครูรู้จักบทบาทและสิ่งที่จะได้รับ</h2><div className="form-grid"><Textarea label="รายละเอียดและหน้าที่ความรับผิดชอบ" {...text('description')} required minLength={20} maxLength={12000} rows={7} placeholder="หน้าที่ ภาระการสอน วันทำงาน และรายละเอียดที่ครูควรรู้"/><Input label="เงินเดือนขั้นต่ำ (บาท)" type="number" {...text('salary_min')} min={1} max={MAX_SALARY} help="เว้นทั้งสองช่องเพื่อแสดง ‘ตามตกลง’"/><Input label="เงินเดือนสูงสุด (บาท)" type="number" {...text('salary_max')} min={Number(data.salary_min) || 1} max={MAX_SALARY} required={!!data.salary_min}/><Input label="วันและเวลาเปิดรับ (เวลาประเทศไทย)" type="datetime-local" {...text('opens_at')} required/><Input label="วันและเวลาปิดรับ (เวลาประเทศไทย)" type="datetime-local" {...text('closes_at')} min={data.opens_at} required/></div></>}
 {step === 3 && <><h2>คำถามเพิ่มเติมสำหรับตำแหน่งนี้</h2><p className="muted" style={{ fontSize: 12, marginBottom: 23 }}>ระบบจะใช้โปรไฟล์ครูอัตโนมัติ เพิ่มเฉพาะคำถามที่จำเป็นต่อการพิจารณา</p>{fields.map((field, index) => <section key={field.id} className="question-card"><div className="question-card-head"><b>คำถามที่ {index + 1}</b><div><button type="button" className="icon-button" disabled={index === 0} aria-label="เลื่อนคำถามขึ้น" onClick={() => move(index, -1)}><ChevronUp size={16}/></button><button type="button" className="icon-button" disabled={index === fields.length - 1} aria-label="เลื่อนคำถามลง" onClick={() => move(index, 1)}><ChevronDown size={16}/></button><button type="button" className="icon-button" aria-label="ลบคำถาม" onClick={() => setFields(old => old.filter((_, i) => i !== index))}><Trash2 size={15}/></button></div></div><div className="form-grid"><Input label="คำถาม" id={'question-' + index} value={field.label} onChange={e => changeField(index, { label: e.target.value })} required maxLength={200}/><Select label="รูปแบบคำตอบ" id={'field-type-' + index} value={field.type} onChange={e => changeField(index, { type: e.target.value as FormField['type'] })}><option value="text">ข้อความสั้น</option><option value="textarea">ข้อความยาว</option><option value="yesno">ใช่ / ไม่ใช่</option><option value="select">เลือกจากรายการ</option></Select>{field.type === 'select' && <Input id={'options-' + index} label="ตัวเลือก (คั่นด้วยจุลภาค)" wide defaultValue={field.options?.join(', ')} onBlur={e => changeField(index, { options: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} required maxLength={3000}/>}</div><label className="checkbox-row"><input type="checkbox" checked={field.required} onChange={e => changeField(index, { required: e.target.checked })}/>ต้องตอบคำถามนี้</label></section>)}<button className="btn btn-secondary" type="button" disabled={fields.length >= 20} onClick={() => setFields(old => [...old, { id: crypto.randomUUID(), label: '', type: 'textarea', required: false }])}><Plus size={16}/>เพิ่มคำถาม</button><div className="notice info" style={{ marginTop: 23 }}><FileText size={19}/><p>เวอร์ชัน MVP รองรับข้อความสั้น ข้อความยาว ใช่/ไม่ใช่ และรายการตัวเลือก แบบฟอร์มจะถูกเก็บเป็นเวอร์ชันใหม่ทุกครั้งที่บันทึก เพื่อรักษาข้อมูลใบสมัครเดิม</p></div></>}
 {step === 4 && <><h2>ตรวจสอบก่อนบันทึกฉบับร่าง</h2><div className="read-only-info"><strong>{data.title}</strong>{subjects.find(s => s.id === data.subject_id)?.name} · {data.level} · {data.job_type}<br />{salary(data.salary_min ? Number(data.salary_min) : null, data.salary_max ? Number(data.salary_max) : null)} · {data.vacancies} อัตรา</div><h3 style={{ fontSize: 14 }}>รายละเอียดงาน</h3><p className="prose">{data.description}</p><div className="info-divider"/><h3 style={{ fontSize: 14 }}>คุณสมบัติ</h3><p className="prose">{data.requirements || 'ไม่ได้ระบุเพิ่มเติม'}</p><p className="help-text">ประสบการณ์ขั้นต่ำ {data.min_years} ปี · {data.requires_license ? 'ต้องมีใบอนุญาต' : 'เปิดรับผู้ไม่มีใบอนุญาต'}</p><div className="info-divider"/><h3 style={{ fontSize: 14 }}>คำถามเพิ่มเติม {fields.length} ข้อ</h3>{fields.map(f => <p className="help-text" key={f.id}>{f.label}{f.required ? ' *' : ''}</p>)}<div className="notice" style={{ marginTop: 23 }}><p>หลังบันทึก คุณสามารถเผยแพร่จากหน้าประกาศงานได้เมื่อโรงเรียนผ่านการยืนยันแล้ว คุณสมบัติและแบบฟอร์มของประกาศที่เผยแพร่แล้วจะถูกล็อกเพื่อความชัดเจนต่อผู้สมัคร</p></div></>}
 <div className="form-actions">{step > 0 && <button type="button" className="btn btn-secondary" disabled={mutation.pending} onClick={() => { setStep(s => s - 1); mutation.setError(''); }}><ArrowLeft size={15}/>ย้อนกลับ</button>}{step < 4 ? <button type="submit" className="btn">ถัดไป<ArrowRight size={15}/></button> : <SubmitButton pending={mutation.pending}><Save size={15}/>บันทึกฉบับร่าง</SubmitButton>}</div></form>;
}
