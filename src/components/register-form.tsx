'use client';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight, Eye, EyeOff, School, UserRound } from 'lucide-react';
import { provinceAliases, provinces, schoolTypes } from '@/messages/th';
import { safeReturn, signInHref } from '@/lib/sign-in';
import { saveAfterSignIn } from './actions';
import { Combobox } from './combobox';
import { FormFeedback, SubmitButton, useMutation } from './form-utils';

type Role = 'TEACHER' | 'SCHOOL';
const MIN_PASSWORD = 10;

/** Everything on the form that depends on who is signing up. */
const roles = {
    TEACHER: {
        Icon: UserRound,
        label: 'ฉันเป็นคุณครู',
        hint: 'หางานสอนและสมัครงาน',
        title: 'สร้างบัญชีคุณครู',
        nameLabel: 'ชื่อและนามสกุล',
        nameHelp: undefined,
        emailLabel: 'อีเมล',
        submit: 'สร้างบัญชีคุณครู'
    },
    SCHOOL: {
        Icon: School,
        label: 'ฉันเป็นโรงเรียน',
        hint: 'ประกาศงานและหาครู',
        title: 'ลงทะเบียนโรงเรียน',
        nameLabel: 'ชื่อและนามสกุลผู้ดูแลบัญชี',
        nameHelp: 'ผู้มีอำนาจหรือผู้ได้รับมอบหมายจากโรงเรียน',
        emailLabel: 'อีเมลสำหรับติดต่องาน',
        submit: 'ลงทะเบียนโรงเรียน'
    }
} as const;
const roleOrder: Role[] = ['TEACHER', 'SCHOOL'];
/** Types a school can register as; "other" stays for editing the profile later. */
const registrableTypes = schoolTypes.filter(type => type !== 'อื่น ๆ');

/** `next` is the page a visitor was on, which a new teacher goes back to, and `save` the job they pressed save on there. */
export function RegisterForm({ initialRole = 'TEACHER', next, save }: { initialRole?: string; next?: string; save?: string }) {
    const [role, setRole] = useState<Role>(initialRole === 'SCHOOL' ? 'SCHOOL' : 'TEACHER');
    const [account, setAccount] = useState({ name: '', email: '', password: '' });
    const [school, setSchool] = useState({ name: '', province: '', school_type: '' });
    const [showPassword, setShowPassword] = useState(false);
    const mutation = useMutation('auth/register');
    const copy = roles[role];
    const back = safeReturn(next);
    const saving = role === 'TEACHER' && back ? save : undefined;
    const remaining = Math.max(0, MIN_PASSWORD - account.password.length);

    function choose(chosen: Role) {
        setRole(chosen);
        // Keep the address shareable: /register?role=SCHOOL opens on the school form.
        const url = new URL(window.location.href);
        if (chosen === 'SCHOOL')
            url.searchParams.set('role', chosen);
        else
            url.searchParams.delete('role');
        window.history.replaceState(null, '', url);
    }
    const editAccount = (field: keyof typeof account) => (event: React.ChangeEvent<HTMLInputElement>) => setAccount({ ...account, [field]: event.target.value });
    const editSchool = (field: keyof typeof school) => (event: React.ChangeEvent<HTMLInputElement>) => setSchool({ ...school, [field]: event.target.value });
    const chooseSchool = (field: keyof typeof school) => (value: string) => setSchool(current => ({ ...current, [field]: value }));

    return <form className="register-form" data-role={role} onSubmit={async event => {
        event.preventDefault();
        const consent = new FormData(event.currentTarget).get('consent') === 'on';
        await mutation.submit({ ...account, role, consent, ...(role === 'SCHOOL' ? { school } : {}) }, role === 'TEACHER' ? back : undefined, saving ? ({ user }) => saveAfterSignIn(saving, user?.role) : undefined);
    }}>
        <fieldset className="role-switch">
            <legend className="sr-only">ประเภทบัญชี</legend>
            <span className="role-switch-thumb" aria-hidden="true"/>
            {roleOrder.map(key => {
                const { Icon, label, hint } = roles[key];
                return <label key={key} className="role-option">
                    <input type="radio" name="role" value={key} checked={role === key} onChange={() => choose(key)}/>
                    <Icon size={20} aria-hidden="true"/>
                    <span><b>{label}</b><small>{hint}</small></span>
                </label>;
            })}
        </fieldset>

        <div key={`${role}-head`} className="register-head">
            <h1>{copy.title}</h1>
            {saving && <p className="auth-subtitle">สร้างบัญชีแล้วเราจะบันทึกงานที่คุณเลือก และพากลับไปหน้าเดิม</p>}
        </div>

        <FormFeedback error={mutation.error}/>

        {role === 'SCHOOL' && <fieldset key="school" className="register-group">
            <legend>ข้อมูลโรงเรียน</legend>
            <div className="field">
                <label htmlFor="school_name">ชื่อโรงเรียน<span className="required">*</span></label>
                <input id="school_name" name="school_name" autoComplete="organization" required minLength={3} maxLength={200} placeholder="เช่น โรงเรียนบ้านหนองบัว" value={school.name} onChange={editSchool('name')}/>
            </div>
            <div className="register-pair">
                <div className="field">
                    <label htmlFor="school_province">จังหวัด<span className="required">*</span></label>
                    <Combobox id="school_province" name="school_province" noun="จังหวัด" required placeholder="พิมพ์หรือเลือกจังหวัด" options={provinces} aliases={provinceAliases} value={school.province} onChange={chooseSchool('province')}/>
                </div>
                <div className="field">
                    <label htmlFor="school_type">ประเภทโรงเรียน<span className="required">*</span></label>
                    <Combobox id="school_type" name="school_type" noun="ประเภทโรงเรียน" required placeholder="พิมพ์หรือเลือกประเภท" options={registrableTypes} value={school.school_type} onChange={chooseSchool('school_type')}/>
                </div>
            </div>
        </fieldset>}

        <fieldset key={`${role}-account`} className="register-group">
            {role === 'SCHOOL' && <legend>ผู้ดูแลบัญชี</legend>}
            <div className="field">
                <label htmlFor="name">{copy.nameLabel}<span className="required">*</span></label>
                <input id="name" name="name" autoComplete="name" required minLength={2} maxLength={200} value={account.name} onChange={editAccount('name')} aria-describedby={copy.nameHelp ? 'name-hint' : undefined}/>
                {copy.nameHelp && <small id="name-hint">{copy.nameHelp}</small>}
            </div>
            <div className="field">
                <label htmlFor="email">{copy.emailLabel}<span className="required">*</span></label>
                <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} value={account.email} onChange={editAccount('email')}/>
            </div>
            <div className="field">
                <div className="field-label-row">
                    <label htmlFor="password">รหัสผ่าน<span className="required">*</span></label>
                    <small id="password-hint" className="password-hint" data-done={remaining === 0 || undefined}>{!account.password ? `อย่างน้อย ${MIN_PASSWORD} ตัวอักษร` : remaining ? `อีก ${remaining} ตัวอักษร` : 'ความยาวผ่านแล้ว'}</small>
                </div>
                <div className="password-wrap">
                    <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={MIN_PASSWORD} maxLength={128} value={account.password} onChange={editAccount('password')} aria-describedby="password-hint"/>
                    <button className="icon-button" type="button" aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
                </div>
                <div className="password-meter" aria-hidden="true" data-done={remaining === 0 || undefined}><i style={{ '--fill': (MIN_PASSWORD - remaining) / MIN_PASSWORD } as CSSProperties}/></div>
            </div>
        </fieldset>

        <label className="checkbox-row"><input name="consent" type="checkbox" required/><span>ฉันยอมรับ<Link href="/terms" target="_blank">เงื่อนไขการใช้งาน</Link> และรับทราบ<Link href="/privacy" target="_blank">นโยบายความเป็นส่วนตัว</Link></span></label>
        <SubmitButton pending={mutation.pending}>{copy.submit}<ArrowRight size={16}/></SubmitButton>
        <p className="auth-switch">มีบัญชีอยู่แล้ว? <Link href={back ? signInHref('/login', back, save) : '/login'}>เข้าสู่ระบบ</Link></p>
    </form>;
}
