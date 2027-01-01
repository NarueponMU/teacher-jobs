'use client';
import { useState } from 'react';
import type { FocusEvent, FormEvent, ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CircleAlert, LoaderCircle, MessageCircleQuestion, Send, UserRound } from 'lucide-react';
import type { FormField, JobView, Profile, User } from '@/lib/types';
import type { ProfilePart } from '@/lib/profile-form';
import { api } from './actions';
import { Choices, FieldError, Input, Select, Textarea } from './form-utils';
import { LetterArt, SendScene } from './paper-art';
import { pressed, StepBoard, useDraft, useStep, useStepFocus, WhenSeen } from './step-form';

type Step = 'check' | 'questions' | 'send';
const icons: Record<Step, ReactNode> = { check: <UserRound size={19}/>, questions: <MessageCircleQuestion size={19}/>, send: <Send size={18}/> };
const names: Record<Step, [name: string, short: string]> = { check: ['ข้อมูลของคุณ', 'ข้อมูล'], questions: ['คำถามจากโรงเรียน', 'คำถาม'], send: ['ตรวจและส่ง', 'ส่ง'] };
const licenseLabels: Record<string, string> = { VALID: 'มีใบอนุญาต', PENDING: 'กำลังดำเนินการ', EXPIRED: 'หมดอายุ', NONE: 'ยังไม่มี' };
const NO_ANSWERS: Record<string, string> = {};

export function ApplicationForm({ job, profile, fields, user, resumeName, notice }: {
    job: Pick<JobView, 'id' | 'title' | 'school_name' | 'form_version_id'>;
    profile: Profile;
    fields: FormField[];
    user: Pick<User, 'id' | 'name' | 'email'>;
    resumeName?: string;
    /** What to know before sending, above the consent. */
    notice?: ReactNode;
}) {
    const router = useRouter();
    const { values: answers, setValues: setAnswers } = useDraft(`apply:${user.id}:${job.id}`, NO_ANSWERS);
    const unanswered = fields.filter(field => field.required && !answers[field.id]?.trim());
    const answered = !unanswered.length && fields.some(field => answers[field.id]);
    const steps: Step[] = fields.length ? ['check', 'questions', 'send'] : ['check', 'send'];
    // The last step opens only with every required answer in place, whatever the address says.
    const [step, go] = useStep<Step>('step', unanswered.length ? steps.slice(0, -1) : steps, 'check');
    const at = steps.indexOf(step);
    const [reached, setReached] = useState(at);
    const [checked, setChecked] = useState<string[]>([]);
    const [consent, setConsent] = useState(false);
    const [consentError, setConsentError] = useState('');
    const [pending, setPending] = useState(false);
    const [failure, setFailure] = useState('');
    const [sent, setSent] = useState('');
    const { card, toProblem } = useStepFocus(sent ? 'sent' : step);

    function open(target: Step) {
        setFailure('');
        setReached(old => Math.max(old, steps.indexOf(target)));
        go(target);
    }
    function leave(event: FocusEvent<HTMLFormElement>) {
        const { name } = event.target as unknown as HTMLInputElement;
        if (answers[name] !== undefined)
            setChecked(old => [...old, name]);
    }
    async function next(event: FormEvent) {
        event.preventDefault();
        if (pending)
            return;
        if (step === 'questions' && unanswered.length) {
            setChecked(fields.map(field => field.id));
            setFailure('ยังไปต่อไม่ได้ ตอบคำถามที่มีข้อความสีแดงก่อน');
            return toProblem();
        }
        if (step !== 'send')
            return open(steps[at + 1]);
        if (!consent) {
            setConsentError('เลือกช่องนี้เพื่ออนุญาตให้โรงเรียนดูใบสมัคร');
            return toProblem();
        }
        setPending(true);
        setFailure('');
        try {
            const result = await api('applications', { job_id: job.id, form_version_id: job.form_version_id, answers, consent });
            setAnswers(NO_ANSWERS);
            setSent(result.redirect ?? '/teacher/applications');
        }
        catch (error) {
            setFailure((error as Error).message);
        }
        finally {
            setPending(false);
        }
    }

    if (sent) {
        // The bar's notification count comes from the server. Not refreshed before leaving: this address now leads to the application.
        const leaveFor = (href: string) => ({ href, onNavigate: (event: { preventDefault: () => void }) => { event.preventDefault(); router.push(href); router.refresh(); } });
        return <div className="step-layout is-sent"><div className="step-form step-done" ref={card}>
            <SendScene/>
            <h2 tabIndex={-1}>ส่งใบสมัครแล้ว</h2>
            <p>{job.school_name}ได้รับใบสมัครตำแหน่ง{job.title}ของคุณแล้ว เมื่อโรงเรียนเปลี่ยนสถานะ คุณจะได้รับแจ้งเตือนในเว็บนี้</p>
            <div className="step-actions"><Link {...leaveFor(sent)} className="btn">ติดตามใบสมัคร<ArrowRight size={17}/></Link><Link {...leaveFor('/jobs')} className="btn btn-secondary">ดูงานอื่น</Link></div>
        </div></div>;
    }
    const note: Record<Step, string> = { check: reached > 0 ? 'ตรวจแล้ว' : 'กำลังตรวจ', questions: unanswered.length ? `เหลือ ${unanswered.length} ข้อ` : answered ? 'ตอบแล้ว' : 'ไม่บังคับ', send: consent ? 'พร้อมส่ง' : 'ยังไม่ส่ง' };
    const edit = (part: ProfilePart, name: string) => <Link className="text-link" href={`/teacher/profile?${new URLSearchParams({ part, next: `/jobs/${job.id}/apply` })}`}>แก้{name}</Link>;
    return <div className="step-layout">
        <StepBoard label="ขั้นตอนสมัครงาน" current={step} onSelect={open}
            steps={steps.map((id, index) => ({ id, name: names[id][0], short: names[id][1], icon: icons[id], note: note[id], done: id === 'check' ? reached > 0 : id === 'questions' && (answered || !unanswered.length && reached > index), locked: index > reached || id === 'send' && unanswered.length > 0 }))}
            picture={<WhenSeen show={step === 'send' ? consent ? 3 : 2 : step === 'questions' && answered ? 2 : 1}>{written => <LetterArt written={written}/>}</WhenSeen>}>
            <p className="step-figure">{job.title}</p>
            <p>{job.school_name}</p>
        </StepBoard>
        <div className="step-form" ref={card}><form noValidate onSubmit={next} onBlur={leave} aria-labelledby="step-title">
            {step === 'check' && <>
                <div className="step-head"><h2 id="step-title" tabIndex={-1}>นี่คือข้อมูลที่โรงเรียนจะเห็น</h2><p>เราส่งสำเนา ณ ตอนที่คุณกดส่ง แก้โปรไฟล์ทีหลังจะไม่เปลี่ยนใบสมัครนี้</p></div>
                <Sheet title="ข้อมูลติดต่อ" edit={edit('contact', 'ข้อมูลติดต่อ')} rows={[['ชื่อ', user.name], ['อีเมล', user.email], ['เบอร์โทรศัพท์', profile.phone]]}/>
                <Sheet title="การสอน" edit={edit('teaching', 'การสอน')} rows={[['ระดับชั้น', profile.level], ['ประสบการณ์', `${profile.years} ปี`]]}/>
                <Sheet title="วุฒิการศึกษา" edit={edit('education', 'วุฒิการศึกษา')} rows={[['ระดับการศึกษา', profile.degree], ['สาขาวิชา', profile.major], ['สถาบัน', profile.university], ['ใบอนุญาต', licenseLabels[profile.license] ?? 'ยังไม่มี']]}/>
                <Sheet title="เรื่องราวของคุณ" edit={edit('story', 'เรื่องราว')} rows={[['แนะนำตัว', profile.headline], ['แนวการสอน', profile.summary], ['ประสบการณ์', profile.experience]]} long/>
                <Sheet title="เอกสาร" edit={edit('wishes', 'เอกสาร')} rows={[['Resume', profile.resume_id && <a className="text-link" href={`/api/documents/${profile.resume_id}`} target="_blank" rel="noreferrer">{resumeName || 'เปิดเอกสาร'}</a>], ['Portfolio', profile.portfolio_url && <a className="text-link" href={profile.portfolio_url} target="_blank" rel="noreferrer">{profile.portfolio_url}</a>]]}/>
                <p className="step-aside">โรงเรียนเห็นคะแนนความเหมาะสมกับงานนี้ด้วย คิดจากกลุ่มสาระ วุฒิ ประสบการณ์ ระดับชั้น จังหวัด ทักษะ และเงินเดือนที่คาดหวังในโปรไฟล์ของคุณ</p>
            </>}
            {step === 'questions' && <>
                <div className="step-head"><h2 id="step-title" tabIndex={-1}>คำถามจากโรงเรียน</h2><p>{job.school_name}อยากรู้เรื่องเหล่านี้จากคุณ</p></div>
                <div className="step-fields">{fields.map(field => <Question key={field.id} field={field} value={answers[field.id] ?? ''} onChange={value => { setAnswers(old => ({ ...old, [field.id]: value })); setFailure(''); }}
                    error={checked.includes(field.id) && unanswered.includes(field) ? 'ตอบคำถามนี้ก่อนไปต่อ' : undefined}/>)}</div>
            </>}
            {step === 'send' && <>
                <div className="step-head"><h2 id="step-title" tabIndex={-1}>ตรวจอีกครั้งก่อนส่ง</h2><p>ใบสมัครตำแหน่ง{job.title} ถึง{job.school_name}</p></div>
                <Sheet title="ผู้สมัคร" edit={<button type="button" className="text-link" onClick={() => open('check')}>ดูข้อมูลทั้งหมด</button>} rows={[['ชื่อ', user.name], ['อีเมล', user.email], ['เบอร์โทรศัพท์', profile.phone]]}/>
                {fields.length > 0 && <Sheet title="คำตอบของคุณ" edit={<button type="button" className="text-link" onClick={() => open('questions')}>แก้คำตอบ</button>} rows={fields.map(field => [field.label, answers[field.id]])} long/>}
                {notice}
                <div className="step-consent" data-invalid={consentError ? '' : undefined}>
                    <label className="checkbox-row"><input type="checkbox" name="consent" id="consent" checked={consent} required aria-invalid={!!consentError} aria-describedby={`consent-hint${consentError ? ' consent-error' : ''}`} onChange={e => { setConsent(e.target.checked); setConsentError(''); }}/>
                        <span>ฉันยืนยันว่าข้อมูลถูกต้อง และยินยอมให้โรงเรียนนี้เข้าถึงข้อมูลใบสมัครเพื่อพิจารณาการจ้างงาน</span></label>
                    <FieldError id="consent">{consentError}</FieldError>
                    <small id="consent-hint">โรงเรียนจะเข้าถึงข้อมูลติดต่อ ประวัติ และเอกสารที่แนบในโปรไฟล์ เพื่อพิจารณาใบสมัครนี้</small>
                </div>
            </>}
            <div className="step-foot">
                {failure && <p role="alert" className="step-failure"><CircleAlert size={18} aria-hidden="true"/>{failure}</p>}
                <div className="step-actions">
                    {at > 0 && <button type="button" className="btn btn-secondary step-back" onMouseDown={pressed.onMouseDown} onClick={e => { pressed.onClick(e); open(steps[at - 1]); }}><ArrowLeft size={18} aria-hidden="true"/><span>ย้อนกลับ</span></button>}
                    <button type="submit" className="btn" aria-disabled={pending} {...pressed}>{pending && <LoaderCircle size={17} className="spin" aria-hidden="true"/>}{step === 'send' ? <>{!pending && <Send size={17} aria-hidden="true"/>}ส่งใบสมัคร</> : <>{step === 'check' ? 'ข้อมูลถูกต้อง ไปต่อ' : 'ตรวจใบสมัคร'}<ArrowRight size={17} aria-hidden="true"/></>}</button>
                </div>
            </div>
        </form></div>
    </div>;
}

/** A group of answers to read through, with the way to change them. An empty one says so. */
function Sheet({ title, edit, rows, long }: { title: string; edit: ReactNode; rows: [string, ReactNode][]; long?: boolean }) {
    return <section className="step-sheet"><div><h3>{title}</h3>{edit}</div>
        <dl data-long={long || undefined}>{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value || <span className="muted">ยังไม่ได้ระบุ</span>}</dd></div>)}</dl></section>;
}

/** A school's own question. Up to five options are all in view; more go into a list. */
function Question({ field, value, onChange, error }: { field: FormField; value: string; onChange: (value: string) => void; error?: string }) {
    const { id, label, required, type } = field;
    const options = type === 'yesno' ? ['ใช่', 'ไม่ใช่'] : field.options ?? [];
    const props = { label, required, error, optional: !required };
    const typed = { ...props, id, name: id, value, maxLength: 5000, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
    if (type === 'textarea')
        return <Textarea {...typed} rows={5}/>;
    if (type === 'text')
        return <Input {...typed} wide autoComplete="off"/>;
    if (options.length > 5)
        return <Select {...props} id={id} name={id} value={value} onChange={e => onChange(e.target.value)} wide><option value="">เลือกคำตอบ</option>{options.map(option => <option key={option}>{option}</option>)}</Select>;
    return <Choices {...props} name={id} value={value} onChange={onChange} options={[...options.map(option => ({ value: option, label: option })), ...(required ? [] : [{ value: '', label: 'ไม่ตอบ' }])]}/>;
}
