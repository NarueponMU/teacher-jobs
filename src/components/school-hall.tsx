'use client';
import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, FormEvent, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Bus, Check, CircleAlert, CircleCheck, Gift, GraduationCap, Globe, HeartPulse, House, LoaderCircle, MapPin, Palmtree, Pencil, PiggyBank, Plus, Shirt, ShieldCheck, Sprout, Umbrella, Utensils } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { School } from '@/lib/types';
import { benefitsIn, commonBenefits, linkFrom, MIN_ABOUT, schoolErrors, schoolFieldNames, schoolPayload, schoolValues, storyOpenings, toldIn, withBenefits, withoutBenefit } from '@/lib/school-form';
import type { SchoolField, SchoolValues } from '@/lib/school-form';
import { kindOf, monogram } from '@/lib/schools';
import { provinceAliases, provinces, schoolTypes } from '@/messages/th';
import { asksForPapers, identityChanges } from '@/services/rules';
import { api, Confirmation } from './actions';
import { Combobox } from './combobox';
import { Choices, Field, Input, Picked, Textarea } from './form-utils';
import { Porch } from './school-porch';
import { pressed, useDraft } from './step-form';

/* The school's profile as the school itself: the building of /schools, as wide as the page. Its name stands on the roof, as on
   many schools in Thailand, and the wall below holds the form beside the board teachers read. */

const benefitIcons: Record<string, LucideIcon> = {
    'ประกันสังคม': Umbrella, 'ประกันสุขภาพ': HeartPulse, 'กองทุนสำรองเลี้ยงชีพ': PiggyBank, 'อาหารกลางวัน': Utensils, 'ที่พักครู': House,
    'รถรับส่ง': Bus, 'ทุนพัฒนาบุคลากร': Sprout, 'ส่วนลดค่าเรียนบุตร': GraduationCap, 'ทุนศึกษาต่อ': BookOpen, 'โบนัสประจำปี': Gift, 'หยุดช่วงปิดเทอม': Palmtree, 'ชุดเครื่องแบบ': Shirt,
} satisfies Record<typeof commonBenefits[number], LucideIcon>;
const isCommon = (benefit: string) => benefit in benefitIcons;

/** The roof with what is painted on it. Another kind of school paints it over from the gable on. */
export function SchoolRoof({ school, initials, hiring, verified }: {
    school: Pick<School, 'name' | 'school_type' | 'province' | 'district'>;
    initials?: string;
    hiring: boolean;
    verified: boolean;
}) {
    const { name, district, province } = school, kind = kindOf(school.school_type);
    const [coat, setCoat] = useState({ kind, under: kind });
    if (coat.kind !== kind)
        setCoat({ kind, under: coat.kind });
    return <div className="hall-roof">
        <span className="hall-coat" data-kind={coat.under}/>
        {coat.kind !== coat.under && <span key={coat.kind} className="hall-coat is-fresh" data-kind={coat.kind}/>}
        <Porch letters={name.trim() ? monogram({ name, initials: initials ?? 'TM' }) : ''} hiring={hiring}/>
        <div className="hall-sign">
            <p className="hall-name" data-long={name.length > 34 || undefined}>{name.trim() || 'ชื่อโรงเรียนของคุณ'}</p>
            <p className="hall-place"><MapPin size={17} aria-hidden="true"/><span>{district.trim() || <i>อำเภอหรือเขต</i>}, {province || <i>จังหวัด</i>}</span>
                {verified && <span className="hall-verified"><ShieldCheck size={17} aria-hidden="true"/>ยืนยันโรงเรียนแล้ว</span>}</p>
        </div>
        {kind && <span className="hall-kind">{kind}</span>}
    </div>;
}

export function BenefitList({ text }: { text: string }) {
    return <ul className="benefit-list">{benefitsIn(text).map(benefit => {
        const Icon = benefitIcons[benefit] ?? Check;
        return <li key={benefit}><Icon size={18} aria-hidden="true"/><span>{benefit}</span></li>;
    })}</ul>;
}

/** One thing teachers read. Pressing anywhere on it leads to its field; what is not there yet is a dotted outline. */
function BoardPart({ field, title, empty, onEdit, children }: { field: SchoolField; title: string; empty: string; onEdit: (field: SchoolField) => void; children?: ReactNode }) {
    return <section className="hall-part" data-empty={children ? undefined : ''}>
        <h3>{title}<button type="button" onClick={() => onEdit(field)} aria-label={`${children ? 'แก้' : 'เพิ่ม'}${schoolFieldNames[field]}`}>{children ? <Pencil size={15} aria-hidden="true"/> : <Plus size={16} aria-hidden="true"/>}</button></h3>
        {children || <p>{empty}</p>}
    </section>;
}
function SchoolBoard({ values, onEdit }: { values: SchoolValues; onEdit: (field: SchoolField) => void }) {
    const about = toldIn(values.about), website = linkFrom(values.website);
    return <aside className="hall-board" aria-labelledby="board-title">
        <h2 id="board-title">คุณครูจะได้อ่าน</h2>
        <BoardPart field="about" title="รู้จักโรงเรียน" empty="ยังไม่มีคำแนะนำโรงเรียน คุณครูอ่านส่วนนี้ก่อนตัดสินใจสมัคร" onEdit={onEdit}>{about && <p className="board-about">{about}</p>}</BoardPart>
        <BoardPart field="benefits" title="สวัสดิการ" empty="ยังไม่ได้บอกสวัสดิการ" onEdit={onEdit}>{benefitsIn(values.benefits).length > 0 && <BenefitList text={values.benefits}/>}</BoardPart>
        <BoardPart field="website" title="เว็บไซต์" empty="ใส่หรือไม่ใส่ก็ได้" onEdit={onEdit}>{website && <p className="board-link"><Globe size={17} aria-hidden="true"/>{website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</p>}</BoardPart>
    </aside>;
}

function Benefits({ text, onChange }: { text: string; onChange: (text: string) => void }) {
    const [typed, setTyped] = useState('');
    const field = useRef<HTMLInputElement>(null);
    const chosen = benefitsIn(text), own = chosen.filter(benefit => !isCommon(benefit));
    const add = (more: string) => { onChange(withBenefits(text, more)); setTyped(''); };
    /** What was added stands above the field and pushes it down; it stays in sight for the next one. */
    function addTyped() {
        flushSync(() => add(typed));
        field.current!.focus();
        field.current!.scrollIntoView({ block: 'nearest' });
    }
    return <fieldset className="field wide benefits" aria-labelledby="benefits-title">
        <div className="benefit-offers">{commonBenefits.map(benefit => {
            const Icon = benefitIcons[benefit], on = chosen.includes(benefit);
            return <label key={benefit} className="benefit"><input type="checkbox" checked={on} onChange={() => onChange(on ? withoutBenefit(text, benefit) : withBenefits(text, benefit))}/><Icon size={20} aria-hidden="true"/><span>{benefit}</span></label>;
        })}</div>
        <label htmlFor="benefits">สวัสดิการอื่นของโรงเรียน</label>
        <Picked label="สวัสดิการอื่นที่เพิ่มไว้" items={own} onRemove={benefit => { onChange(withoutBenefit(text, benefit)); field.current?.focus(); }}/>
        <div className="tag-entry">
            <input ref={field} id="benefits" type="text" value={typed} maxLength={200} enterKeyHint="done" autoComplete="off" placeholder="เช่น บ้านพักในโรงเรียน"
                onChange={e => setTyped(e.target.value)} onBlur={() => typed.trim() && add(typed)}
                onPaste={e => {
                    // A list copied from a document comes in at once, a line for each.
                    const list = e.clipboardData.getData('text');
                    if (benefitsIn(list).length > 1) {
                        e.preventDefault();
                        add(list);
                    }
                }}
                onKeyDown={e => {
                    if (e.key === 'Enter' && typed.trim() && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        addTyped();
                    }
                }}/>
            <button type="button" className="btn btn-secondary" disabled={!typed.trim()} onMouseDown={e => e.preventDefault()} onClick={addTyped}>เพิ่ม</button>
        </div>
    </fieldset>;
}

export function SchoolForm({ school, owner, openings = 0 }: {
    /** Nothing yet for an account that has no school. */
    school: School | null;
    /** Whose answers these are, for what is kept while the tab is open. */
    owner: string;
    /** Posts teachers can apply for now. */
    openings?: number;
}) {
    const router = useRouter();
    const [kept, setKept] = useState(() => schoolValues(school));
    const { values, setValues, changed } = useDraft(`school:${owner}`, kept);
    const [checked, setChecked] = useState<readonly SchoolField[]>([]);
    const [pending, setPending] = useState(false);
    const [failure, setFailure] = useState('');
    const [saved, setSaved] = useState(false);
    /** The changes that were just dropped, to take back. */
    const [dropped, setDropped] = useState<SchoolValues>();
    const [asking, setAsking] = useState(false);
    const form = useRef<HTMLFormElement>(null);

    const errors = schoolErrors(values);
    const wrong = Object.keys(errors) as SchoolField[];
    const shown = Object.fromEntries(checked.map(field => [field, errors[field]])) as typeof errors;
    /** The papers come next: they have not been sent, or have to be sent again. */
    const onward = !school || asksForPapers(school);
    const verified = school?.verification === 'VERIFIED';
    /** Its papers are being checked, for the name, kind and province they were sent with. */
    const waiting = school?.verification === 'PENDING';
    const proveAgain = verified || waiting ? identityChanges(kept, schoolPayload(values)) : [];
    const left = MIN_ABOUT - toldIn(values.about).length;

    const check = (fields: SchoolField[]) => setChecked(old => [...new Set([...old, ...fields])]);
    function change(next: SchoolValues) {
        setValues(next);
        setFailure('');
        setSaved(false);
        setDropped(undefined);
    }
    const set = (field: SchoolField, value: string) => change({ ...values, [field]: value });
    const typed = (field: SchoolField) => ({ name: field, value: values[field], error: shown[field], onChange: (e: { target: { value: string } }) => set(field, e.target.value) });
    /** An answer is checked once its field is left. One that is still empty can wait until saving. */
    function leave(event: FocusEvent<HTMLFormElement>) {
        const field = (event.target as unknown as HTMLInputElement).name as SchoolField;
        if (!values[field])
            return;
        check([field]);
        if (field === 'website' && linkFrom(values.website) !== values.website)
            setValues(old => ({ ...old, website: linkFrom(old.website) }));
    }
    function edit(field: SchoolField) {
        const box = form.current!.querySelector<HTMLElement>(`#${field}`)!;
        box.closest('.field')!.scrollIntoView({ block: 'center' });
        (box.querySelector<HTMLElement>('input:checked') ?? box.querySelector<HTMLElement>('input') ?? box).focus({ preventScroll: true });
    }
    /** Writes the first words of a story, with the cursor behind them. */
    function begin(words: string) {
        flushSync(() => set('about', values.about.trim() ? `${values.about.trimEnd()}\n${words}` : words));
        const field = form.current!.querySelector<HTMLTextAreaElement>('#about')!;
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        if (pending)
            return;
        if (wrong.length) {
            check(wrong);
            return edit(wrong[0]);
        }
        if (!changed)
            return onward ? router.push('/school/verification') : undefined;
        if (proveAgain.length)
            return setAsking(true);
        void save();
    }
    async function save() {
        const answers = schoolPayload(values);
        setAsking(false);
        setPending(true);
        setFailure('');
        try {
            const { redirect } = await api('schools', { ...answers, ...(school && { id: school.id }) });
            setKept(answers);
            // What was typed while this was on its way is still to be saved.
            setValues(now => now === values ? answers : now);
            setChecked([]);
            setDropped(undefined);
            setSaved(true);
            if (redirect)
                router.push(redirect);
            router.refresh();
        }
        catch (error) {
            setFailure((error as Error).message);
        }
        finally {
            setPending(false);
        }
    }
    useEffect(() => {
        // The key itself, for on a Thai keyboard it types another letter.
        const key = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.code === 'KeyS') {
                event.preventDefault();
                form.current?.requestSubmit();
            }
        };
        document.addEventListener('keydown', key);
        return () => document.removeEventListener('keydown', key);
    }, []);

    const status = pending ? 'กำลังบันทึก' : wrong.length ? `เหลืออีก ${wrong.length} อย่าง` : proveAgain.length ? waiting ? 'บันทึกแล้วต้องส่งเอกสารใหม่' : 'บันทึกแล้วต้องยืนยันใหม่' : changed ? 'ยังไม่ได้บันทึก'
        : dropped ? 'กลับเป็นข้อมูลที่บันทึกไว้แล้ว' : saved ? 'บันทึกข้อมูลแล้ว' : 'ข้อมูลครบแล้ว เหลือส่งเอกสาร';
    return <>
        <form ref={form} className="hall" data-kind={kindOf(values.school_type)} noValidate onSubmit={submit} onBlur={leave} aria-label="ข้อมูลโรงเรียน">
            <SchoolRoof school={values} initials={school?.initials} hiring={openings > 0} verified={verified && !proveAgain.length}/>
            <div className="hall-wall">
                <div className="hall-rooms">
                    <section aria-labelledby="identity-title">
                        <h2 id="identity-title">โรงเรียนของคุณ</h2>
                        {verified && <p className="hall-note">เปลี่ยนชื่อ ประเภท หรือจังหวัดเมื่อไหร่ ต้องส่งเอกสารยืนยันโรงเรียนใหม่</p>}
                        {waiting && <p className="hall-note">ทีมงานกำลังตรวจเอกสารของคุณ ถ้าเปลี่ยนชื่อ ประเภท หรือจังหวัด ต้องส่งเอกสารใหม่</p>}
                        <div className="step-fields">
                            <Input {...typed('name')} label="ชื่อโรงเรียนภาษาไทย" required wide maxLength={200} autoComplete="organization"/>
                            <Choices name="school_type" label="ประเภทโรงเรียน" className="is-roofs" required value={values.school_type} onChange={value => set('school_type', value)} error={shown.school_type}
                                options={schoolTypes.map(type => ({ value: type, label: kindOf(type), kind: kindOf(type) }))}/>
                            <Input {...typed('district')} label="อำเภอหรือเขต" required maxLength={200} autoComplete="address-level2" placeholder="เช่น พุทธมณฑล"/>
                            <Field id="province" label="จังหวัด" required error={shown.province}><Combobox id="province" name="province" noun="จังหวัด" options={provinces} aliases={provinceAliases} value={values.province} onChange={value => set('province', value)}
                                required placeholder="พิมพ์ชื่อ เช่น กทม" invalid={!!shown.province} describedBy={shown.province && 'province-error'}/></Field>
                            <Input {...typed('website')} label="เว็บไซต์" optional wide type="url" inputMode="url" maxLength={200} autoComplete="url" placeholder="www.school.ac.th"/>
                        </div>
                    </section>
                    <section aria-labelledby="about-title">
                        <h2 id="about-title">แนะนำโรงเรียน</h2>
                        <div className="step-fields">
                            <Textarea {...typed('about')} label="เล่าให้คุณครูรู้จักโรงเรียนและการทำงานที่นี่" required maxLength={12000} rows={5}
                                help={left <= 0 || shown.about ? undefined : left < MIN_ABOUT ? `อีก ${left} ตัวอักษรก็พอ` : `อย่างน้อย ${MIN_ABOUT} ตัวอักษร`}/>
                            <div className="tag-offers wide" role="group" aria-label="เริ่มเล่าจากเรื่องเหล่านี้"><span>เริ่มเล่าจากเรื่องเหล่านี้</span>
                                {storyOpenings.filter(({ words }) => !values.about.includes(words)).map(({ ask, words }) => <button key={words} type="button" onClick={() => begin(words)}>{ask}</button>)}</div>
                        </div>
                    </section>
                    <section aria-labelledby="benefits-title">
                        <h2 id="benefits-title">สวัสดิการที่มีให้คุณครู</h2>
                        <Benefits text={values.benefits} onChange={text => set('benefits', text)}/>
                    </section>
                </div>
                <SchoolBoard values={values} onEdit={edit}/>
                {(onward || changed || saved || dropped || failure) && <div className="hall-bar">
                    <div className="hall-standing">
                        {failure ? <p role="alert" className="is-wrong"><CircleAlert size={18} aria-hidden="true"/>{failure}</p>
                            : <p role="status">{!wrong.length && !changed && !dropped && <CircleCheck size={18} aria-hidden="true"/>}{status}</p>}
                        {!pending && <div className="hall-ways">
                            {wrong.map(field => <button key={field} type="button" onClick={() => { check([field]); edit(field); }}>{schoolFieldNames[field]}</button>)}
                            {changed && school && <button type="button" className="is-quiet" onClick={() => { change(kept); setChecked([]); setDropped(values); }}>ยกเลิกการแก้ไข</button>}
                            {dropped && <button type="button" onClick={() => change(dropped)}>เอาที่แก้กลับมา</button>}
                        </div>}
                    </div>
                    {changed || wrong.length > 0 ? <button type="submit" className="btn" aria-disabled={pending} {...pressed}>{pending && <LoaderCircle size={17} className="spin" aria-hidden="true"/>}{onward ? 'บันทึกและไปยืนยัน' : 'บันทึกข้อมูล'}</button>
                        : onward && <Link href="/school/verification" className="btn">ไปยืนยันโรงเรียน<ArrowRight size={17} aria-hidden="true"/></Link>}
                </div>}
            </div>
        </form>
        {asking && <Confirmation title={waiting ? 'ต้องส่งเอกสารใหม่' : 'ต้องยืนยันโรงเรียนใหม่'} action={waiting ? 'บันทึกและไปส่งเอกสาร' : 'บันทึกและไปยืนยันใหม่'} onCancel={() => setAsking(false)} onConfirm={save}>
            <dl className="hall-changes">{proveAgain.map(field => <div key={field}><dt>{schoolFieldNames[field]}</dt><dd><del>{kept[field]}</del><ArrowRight size={16} aria-label="เป็น"/><ins>{schoolPayload(values)[field]}</ins></dd></div>)}</dl>
            <p>{waiting ? 'เอกสารที่ส่งไว้จะถูกยกเลิก เพราะเป็นของข้อมูลเดิม ทีมงานจะเริ่มตรวจอีกครั้งเมื่อคุณส่งเอกสารที่ตรงกับข้อมูลใหม่' : openings ? `ประกาศที่เปิดรับอยู่ ${openings} ตำแหน่งจะหยุดแสดง จนกว่าทีมงานจะตรวจเอกสารชุดใหม่เสร็จ` : 'จะเผยแพร่ประกาศงานได้อีกครั้ง เมื่อทีมงานตรวจเอกสารชุดใหม่เสร็จ'}</p>
        </Confirmation>}
    </>;
}
