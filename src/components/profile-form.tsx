'use client';
import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, FormEvent, ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CircleAlert, CircleCheck, GraduationCap, LoaderCircle, MessageCircle, Phone, Presentation } from 'lucide-react';
import type { Job, Profile, Subject, User } from '@/lib/types';
import { asProfile, firstOpenPart, hasLicense, isPartDone, partOfField, profileErrors, profileParts, profilePayload, profileSections, profileValues, tidied } from '@/lib/profile-form';
import type { ProfilePart, ProfileSection, ProfileValues } from '@/lib/profile-form';
import { applicationNeeds, profileCompletion } from '@/services/rules';
import { levels, provinceAliases, provinces } from '@/messages/th';
import { api } from './actions';
import { Combobox } from './combobox';
import { Choices, DocumentUpload, Field, Input, Picked, TagInput, Textarea } from './form-utils';
import { TeacherPortrait } from './paper-art';
import { pressed, StepBoard, useDraft, useStep, useStepFocus, WhenSeen } from './step-form';
import { SubjectIcon } from './subject-icon';

/** The job someone was applying for when the profile turned out to need more. */
export type ReturnTo = Pick<Job, 'title' | 'min_degree' | 'requires_license'> & { href: string; school: string };

const parts: Record<ProfilePart, { short: string; icon: ReactNode; title: string; intro: string }> = {
    contact: { short: 'ติดต่อ', icon: <Phone size={19}/>, title: 'โรงเรียนติดต่อคุณได้ทางไหน', intro: 'โรงเรียนเห็นเบอร์โทรและอีเมลเมื่อคุณสมัครงานกับโรงเรียนนั้นแล้ว' },
    teaching: { short: 'การสอน', icon: <Presentation size={19}/>, title: 'คุณสอนอะไร', intro: 'เราใช้ข้อมูลส่วนนี้หางานที่ตรงกับคุณ' },
    education: { short: 'วุฒิ', icon: <GraduationCap size={19}/>, title: 'คุณเรียนจบอะไรมา', intro: 'ครบส่วนนี้แล้วคุณสมัครงานได้เลย' },
    story: { short: 'เรื่องราว', icon: <MessageCircle size={19}/>, title: 'เล่าเรื่องของคุณ', intro: 'ส่วนนี้ไม่บังคับ แต่ช่วยให้โรงเรียนรู้จักคุณมากกว่าแค่วุฒิ' },
    wishes: { short: 'งาน', icon: <BriefcaseBusiness size={19}/>, title: 'คุณกำลังมองหางานแบบไหน', intro: 'ส่วนนี้ไม่บังคับ และคุณเลือกเองว่าใครจะเห็นอะไร' },
};
const degrees = ['ปริญญาตรี', 'ปริญญาโท', 'ปริญญาเอก', 'อื่น ๆ'];
const licenses = [{ value: 'VALID', label: 'มีและยังใช้ได้' }, { value: 'PENDING', label: 'กำลังดำเนินการ' }, { value: 'EXPIRED', label: 'หมดอายุแล้ว' }, { value: 'NONE', label: 'ยังไม่มี' }];
const same = (names: readonly string[]) => names.map(name => ({ value: name, label: name }));
const left = (section: ProfileSection) => isPartDone(section) ? 'ครบแล้ว' : `เหลือ ${section.total - section.filled} ช่อง`;

export function ProfileForm({ user, profile, subjects, skills, resumeName = '', today, returnTo }: {
    user: Pick<User, 'id' | 'name' | 'email'>;
    profile: Profile | null;
    subjects: Subject[];
    /** Skills that open jobs ask for, to pick from. */
    skills: string[];
    resumeName?: string;
    /** The date in Thailand, as `2026-12-31`. */
    today: string;
    returnTo?: ReturnTo;
}) {
    const router = useRouter();
    const [first] = useState(() => firstOpenPart(profile));
    const [kept, setKept] = useState(() => profileValues(profile));
    const { values, setValues, changed, found } = useDraft(`profile:${user.id}`, kept);
    const [finished, setFinished] = useState(false);
    const [step, go] = useStep('part', [...profileParts.map(part => part.id), ...(finished ? ['done' as const] : [])], first);
    const { card, toProblem } = useStepFocus(step);
    const [checked, setChecked] = useState<readonly (keyof ProfileValues)[]>([]);
    const [pending, setPending] = useState(false);
    const [failure, setFailure] = useState('');
    const [news, setNews] = useState<'saved' | 'ready' | ''>('');
    const [restored, setRestored] = useState(found && changed);
    // Other pages show the profile too, and the browser's back button would bring them back as they were. They are renewed on
    // the way out. A refresh right after saving holds the next part back until the server has answered, and opening a part
    // meanwhile makes Next load the whole page again, without what was just filled in.
    const outdated = useRef(false);
    useEffect(() => () => {
        if (outdated.current)
            router.refresh();
    }, [router]);

    const errors = profileErrors(values);
    const wrong = Object.keys(errors) as (keyof ProfileValues)[];
    const shown = Object.fromEntries(checked.map(field => [field, errors[field]])) as typeof errors;
    const elsewhere = wrong.filter(field => partOfField(field) !== step);
    const willSave = changed && !elsewhere.length;
    const sections = profileSections(asProfile(values));
    const percent = profileCompletion(asProfile(values));
    const needs = returnTo ? applicationNeeds(profilePayload(kept), returnTo) : [];
    const at = profileParts.findIndex(part => part.id === step);
    const last = at === profileParts.length - 1;

    const check = (fields: (keyof ProfileValues)[]) => setChecked(old => [...new Set([...old, ...fields])]);
    const set = <K extends keyof ProfileValues>(field: K, value: ProfileValues[K]) => {
        setValues(old => ({ ...old, [field]: value }));
        setFailure('');
    };
    const typed = (field: 'phone' | 'years' | 'university' | 'major' | 'license_expires' | 'headline' | 'summary' | 'experience' | 'expected_salary' | 'portfolio_url') =>
        ({ name: field, value: values[field], error: shown[field], onChange: (e: { target: { value: string } }) => set(field, e.target.value) });
    /** An answer is checked once its field is left. One that is still empty can wait until going on. */
    function leave(event: FocusEvent<HTMLFormElement>) {
        const field = (event.target as unknown as HTMLInputElement).name as keyof ProfileValues;
        if (values[field])
            check([field]);
    }
    function open(part: ProfilePart) {
        setNews('');
        setFailure('');
        go(part);
    }
    async function next(event: FormEvent) {
        event.preventDefault();
        if (pending)
            return;
        const here = wrong.filter(field => partOfField(field) === step);
        if (here.length || last && wrong.length) {
            const stop = here.length ? here : wrong;
            const part = partOfField(stop[0]);
            check(stop);
            toProblem();
            if (!here.length)
                open(part);
            setFailure(here.length ? 'ยังไปต่อไม่ได้ แก้ช่องที่มีข้อความสีแดงก่อน' : `ยังบันทึกไม่ได้ กรอก${profileParts.find(p => p.id === part)!.name}ให้ครบก่อน`);
            return;
        }
        if (!willSave) {
            if (last)
                setFinished(true);
            setNews('');
            return go(last ? 'done' : profileParts[at + 1].id);
        }
        setPending(true);
        setFailure('');
        try {
            await api('profile', profilePayload(values));
        }
        catch (error) {
            return setFailure((error as Error).message);
        }
        finally {
            setPending(false);
        }
        const wasReady = !Object.keys(profileErrors(kept)).length;
        setKept(tidied(values));
        setValues(tidied(values));
        setRestored(false);
        setNews(wasReady && !returnTo ? 'saved' : 'ready');
        if (last)
            setFinished(true);
        outdated.current = true;
        go(last ? 'done' : profileParts[at + 1].id);
    }

    const back = returnTo && !needs.length && <Link href={returnTo.href} className="btn">กลับไปสมัคร{returnTo.title}<ArrowRight size={17}/></Link>;
    const missing = wrong.length;
    return <div className="step-layout">
        <StepBoard label="ส่วนของโปรไฟล์" current={step} onSelect={open}
            steps={sections.map(section => ({ id: section.id, name: section.name, short: parts[section.id].short, icon: parts[section.id].icon, done: isPartDone(section), note: left(section) }))}
            picture={<WhenSeen show={{ done: sections.filter(isPartDone).map(section => section.id), percent, subject: values.subject_id, cheer: step === 'done' && percent === 100 }}>{show => <TeacherPortrait {...show}/>}</WhenSeen>}>
            <p className="step-figure"><b>{percent}%</b> ของโปรไฟล์</p>
            <p>{missing ? `อีก ${missing} ช่องก็สมัครงานได้` : needs.length ? `งานนี้ต้องมีเพิ่มอีก ${needs.length} อย่าง` : changed ? 'ข้อมูลที่จำเป็นครบแล้ว' : 'คุณสมัครงานได้แล้ว'}</p>
        </StepBoard>
        <div className="step-form" ref={card}>
            <div role="status">{news && step !== 'done' && <div className="step-news"><CircleCheck size={20} aria-hidden="true"/>
                <p>{needs.length ? `บันทึกแล้ว งานนี้ยังต้องมี${needs.map(need => need.text).join(' และ')}` : news === 'ready' ? 'บันทึกแล้ว คุณสมัครงานได้แล้ว' : 'บันทึกแล้ว'}</p>
                {back || (needs.length > 0 && <button type="button" className="btn btn-secondary" onClick={() => open(needs[0].part)}>ไปเพิ่ม<ArrowRight size={17} aria-hidden="true"/></button>) || (news === 'ready' && !returnTo && <Link href="/jobs?sort=recommended" className="btn btn-secondary">ดูงานที่ตรงกับคุณ</Link>)}
            </div>}</div>
            {restored && changed && <div className="step-news is-draft"><p>ข้อมูลที่กรอกค้างไว้ยังอยู่ แต่ยังไม่ได้บันทึก</p>
                <button type="button" className="btn btn-secondary" onClick={() => { setValues(kept); setChecked([]); setRestored(false); }}>ใช้ข้อมูลที่บันทึกล่าสุด</button></div>}
            {step === 'done' ? <Finished percent={percent} sections={sections} onOpen={open}>{back || <Link href="/jobs?sort=recommended" className="btn">ดูงานที่ตรงกับคุณ<ArrowRight size={17}/></Link>}</Finished>
                : <form noValidate onSubmit={next} onBlur={leave} aria-labelledby="step-title">
                    <div className="step-head"><h2 id="step-title" tabIndex={-1}>{parts[step].title}</h2><p>{parts[step].intro}</p></div>
                    <div className="step-fields" key={step}>
                        {step === 'contact' && <>
                            <dl className="account-facts"><div><dt>ชื่อ</dt><dd>{user.name}</dd></div><div><dt>อีเมล</dt><dd>{user.email}</dd></div></dl>
                            <Input {...typed('phone')} label="เบอร์โทรศัพท์" type="tel" inputMode="tel" autoComplete="tel" required maxLength={20} placeholder="081 234 5678"/>
                            <Field id="province" label="จังหวัดที่คุณอยู่" required error={shown.province}><Combobox id="province" name="province" noun="จังหวัด" options={provinces} aliases={provinceAliases} value={values.province} onChange={value => set('province', value)}
                                required placeholder="พิมพ์ชื่อ เช่น กทม" invalid={!!shown.province} describedBy={shown.province && 'province-error'}/></Field>
                        </>}
                        {step === 'teaching' && <>
                            <Choices name="subject_id" label="กลุ่มสาระที่คุณสอน" className="is-subjects" required value={values.subject_id} onChange={value => set('subject_id', value)} error={shown.subject_id}
                                options={subjects.map(subject => ({ value: subject.id, label: subject.name, subject: subject.id, icon: <SubjectIcon id={subject.id}/> }))}/>
                            <Choices name="level" label="ระดับชั้นที่อยากสอน" required options={same(levels)} value={values.level} onChange={value => set('level', value)} error={shown.level}/>
                            <Input {...typed('years')} label="สอนมาแล้วกี่ปี" inputMode="numeric" autoComplete="off" required maxLength={2} help="ครูจบใหม่ใส่ 0"/>
                        </>}
                        {step === 'education' && <>
                            <Choices name="degree" label="ระดับการศึกษาสูงสุด" required options={same(degrees)} value={values.degree} onChange={value => set('degree', value)} error={shown.degree}/>
                            <Input {...typed('university')} label="มหาวิทยาลัยหรือสถาบัน" required maxLength={200}/>
                            <Input {...typed('major')} label="สาขาวิชา" optional maxLength={200} placeholder="เช่น การศึกษาปฐมวัย"/>
                            <Choices name="license" label="ใบอนุญาตประกอบวิชาชีพครู" options={licenses} value={values.license} onChange={value => set('license', value)}/>
                            {hasLicense(values.license) && <Input {...typed('license_expires')} type="date" label="วันหมดอายุของใบอนุญาต" optional
                                help={values.license === 'VALID' && values.license_expires && values.license_expires < today ? 'วันที่นี้ผ่านมาแล้ว ตรวจอีกครั้ง หรือเลือก “หมดอายุแล้ว”' : undefined}/>}
                        </>}
                        {step === 'story' && <>
                            <Input {...typed('headline')} label="แนะนำตัวสั้น ๆ" wide maxLength={200} autoComplete="off" placeholder="เช่น ครูคณิตศาสตร์ที่ชอบให้เด็กได้ลองผิดลองถูก"/>
                            <Textarea {...typed('summary')} label="แนวการสอนของคุณ" maxLength={12000} rows={4} help="คุณสอนอย่างไร ถนัดเรื่องอะไร และอยากให้นักเรียนได้อะไรกลับไป"/>
                            <Textarea {...typed('experience')} label="ประสบการณ์การสอน" maxLength={12000} rows={4} help="ชื่อโรงเรียน ตำแหน่ง ช่วงเวลา และผลงานที่อยากเล่า การฝึกสอนก็นับ"/>
                            <TagInput id="skills" label="ทักษะที่ถนัด" value={values.skills} onChange={value => set('skills', value)} listLabel="ทักษะที่เลือกไว้" placeholder="พิมพ์แล้วกด Enter" suggestions={skills} suggestionsLabel="โรงเรียนกำลังมองหา"/>
                        </>}
                        {step === 'wishes' && <>
                            <Input {...typed('expected_salary')} label="เงินเดือนที่คาดหวัง (บาทต่อเดือน)" inputMode="numeric" autoComplete="off" maxLength={7} placeholder="25000"/>
                            <Field id="preferred_provinces" label="จังหวัดที่อยากทำงาน" help="เลือกได้หลายจังหวัด">
                                <Combobox id="preferred_provinces" name="wanted" noun="จังหวัด" options={provinces.filter(name => !values.preferred_provinces.includes(name))} aliases={provinceAliases} value="" onChange={name => name && set('preferred_provinces', [...values.preferred_provinces, name])}
                                    placeholder="พิมพ์ชื่อเพื่อเพิ่ม" describedBy="preferred_provinces-hint"/>
                                <Picked label="จังหวัดที่เลือกไว้" items={values.preferred_provinces} onRemove={name => { set('preferred_provinces', values.preferred_provinces.filter(old => old !== name)); document.getElementById('preferred_provinces')?.focus(); }}/>
                            </Field>
                            <div className="field wide"><p className="field-title">Resume</p><DocumentUpload value={values.resume_id} name={resumeName} onChange={id => set('resume_id', id)}/>
                                <small>เฉพาะโรงเรียนที่คุณสมัครงานด้วยเท่านั้นที่เปิดดูได้</small></div>
                            <Input {...typed('portfolio_url')} label="ลิงก์ Portfolio" type="url" inputMode="url" wide maxLength={200} placeholder="https://"/>
                            <div className="wide step-checks">
                                <label className="checkbox-row"><input type="checkbox" checked={values.open_to_work} onChange={e => set('open_to_work', e.target.checked)}/><span>ฉันกำลังเปิดรับงานใหม่</span></label>
                                <label className="checkbox-row"><input type="checkbox" checked={values.discoverable} onChange={e => set('discoverable', e.target.checked)}/><span>ให้โรงเรียนที่ผ่านการยืนยันค้นพบฉัน
                                    <small>โรงเรียนจะเห็นชื่อ ความเชี่ยวชาญ จังหวัด และประสบการณ์ ส่วนอีเมล เบอร์โทร และ Resume จะไม่แสดงในหน้าค้นหา</small></span></label>
                            </div>
                        </>}
                    </div>
                    <div className="step-foot">
                        {failure && <p role="alert" className="step-failure"><CircleAlert size={18} aria-hidden="true"/>{failure}</p>}
                        <div className="step-actions">
                            {at > 0 && <button type="button" className="btn btn-secondary step-back" onMouseDown={pressed.onMouseDown} onClick={e => { pressed.onClick(e); open(profileParts[at - 1].id); }}><ArrowLeft size={18} aria-hidden="true"/><span>ย้อนกลับ</span></button>}
                            <button type="submit" className="btn" aria-disabled={pending} {...pressed}>{pending && <LoaderCircle size={17} className="spin" aria-hidden="true"/>}{last ? 'บันทึกโปรไฟล์' : willSave ? 'บันทึกและไปต่อ' : 'ไปต่อ'}{!pending && !last && <ArrowRight size={17} aria-hidden="true"/>}</button>
                        </div>
                        {elsewhere.length > 0 && <small>ระบบจะบันทึกเมื่อช่องที่มี * ครบทั้งสามส่วนแรก</small>}
                    </div>
                </form>}
        </div>
    </div>;
}

/** After the last part: what the profile can do now, and what it could still use. */
function Finished({ percent, sections, onOpen, children }: { percent: number; sections: ProfileSection[]; onOpen: (part: ProfilePart) => void; children: ReactNode }) {
    const open = sections.filter(section => !isPartDone(section));
    return <div className="step-done">
        <h2 tabIndex={-1}>{percent === 100 ? 'โปรไฟล์ของคุณครบแล้ว' : 'บันทึกโปรไฟล์แล้ว'}</h2>
        <p>{percent === 100 ? 'ทุกใบสมัครของคุณจะใช้ข้อมูลชุดนี้ กลับมาแก้ได้ทุกเมื่อ' : 'คุณสมัครงานได้แล้ว ถ้ามีเวลา เติมส่วนที่เหลือให้โรงเรียนรู้จักคุณมากขึ้น'}</p>
        {open.length > 0 && <ul className="step-links">{open.map(section => <li key={section.id}><button type="button" onClick={() => onOpen(section.id)}>{parts[section.id].icon}<span>{section.name}<small>{left(section)}</small></span><ArrowRight size={17} aria-hidden="true"/></button></li>)}</ul>}
        <div className="step-actions">{children}<Link href="/teacher" className="btn btn-secondary">ไปหน้าภาพรวม</Link></div>
    </div>;
}
